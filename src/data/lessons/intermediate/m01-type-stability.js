// レッスン: 型安定性とメモリ割当 — なぜJuliaは速いのかを計測と型から解剖する
// 公式仕様: https://docs.julialang.org/en/v1/manual/performance-tips/
export default {
  id: "type-stability-allocation",
  title: "型安定性とメモリ割当",
  tag: "なぜJuliaは速いのかを計測と型から解剖する",
  reflection: {
    question: "関数の中で合計を計算するループが遅いとき、どこから調べますか？",
    answer: "入力を固定して計算時間とメモリの確保量を測り、合計を入れる変数の型が途中で変わらないか、配列を繰り返しコピーしていないかを調べます。",
  },
  pages: [
    {
      t: "ループの中で、計算に使う型が決まるか",
      b: [
        "Juliaでは、関数に渡した配列の型を手がかりに、`for` の中で繰り返す計算も最適化できます。単位換算のようにドット記法が短く書ける場合も、連続回数のように前の結果を引き継ぐ手順をループで表すと読みやすい場合もあります。",
        "入力の型から関数の返り値の型が決まる性質を**型安定性**といいます。補講「0と0.0で何が変わる？」の遅れを求める関数では、`zero(d)` で入力に合わせてゼロの型を決めました。途中の変数もどの型として扱えばよいか分かると、Juliaは型に合わせて計算方法を決めやすくなります。",
        "ここでは、合計を入れる変数の型や、ループで確保するメモリに注目します。補講「Juliaではなぜforループを使っていいの？」で2通りの換算を試してから読むと、計測の意味をつかみやすくなります。",
      ],
    },
    {
      t: "初回の準備と繰り返しの計算を分けて測る",
      b: [
        "Juliaは、引数の型に合わせて関数の処理を最適化できます（特殊化）。そのための機械語がまだなければ、実行時に作ることがあります。これがJITコンパイルです。初回の `@time` には、その時間とメモリの割当が含まれることがあります。",
        "繰り返し実行するときの時間とメモリ割当を見るには、同じ型の引数で一度ウォームアップしてから複数回測ります。型を変えたり関数を定義し直したりすると、新たにコンパイルが必要になることがあります。精密な比較にはパッケージ `BenchmarkTools.jl` の `@btime`（変数は `$x` と補間してグローバル参照を避ける）を使います。",
      ],
      code: `function stable_weighted_sum(xs::Vector{Int})
    total = 0.0
    for x in xs
        if x > 0
            total += 0.5 * x
        end
    end
    return total
end

xs = collect(-50:200)
stable_weighted_sum(xs) # 1回目: ウォームアップ
println(stable_weighted_sum(xs))
println(@allocated stable_weighted_sum(xs))`,
      out: `10050.0
0`,
      a: [
        "この環境では、ウォームアップ後に `@allocated` で測ったメモリの割当量は `0` バイトでした。計測値はJuliaの版や呼び出し方によって変わることがあります。",
        "もう一つの鉄則は、計測したい処理をトップレベルのグローバル変数ではなく関数の中に入れることです。型注釈のないグローバル変数はいつ別の型の値が代入されるか分からず、コンパイラが型を固定できないからです（定数なら `const THRESHOLD = 0.05` と書きます）。",
      ],
    },
    {
      t: "合計が整数のまま返るのはいつ？",
      b: [
        "先ほどの関数で、もし最初の行を整数の `total = 0` と書いていたらどうなるでしょうか。`xs` の要素がすべて0以下なら `Int64` のまま返り、正の要素が1つでもあれば `total += 0.5 * x` の瞬間に `Float64` へ変わります。",
        "同じ整数の配列を渡しても、条件を満たす値があるかどうかで返り値の型が変わります。負の数と0だけの配列、正の数も含む配列の順に試しましょう。",
      ],
      code: `function unstable_weighted_sum(xs::Vector{Int})
    total = 0          # 整数で開始
    for x in xs
        if x > 0
            total += 0.5 * x  # 最初に足すときに Float64 へ変化
        end
    end
    return total
end

println(unstable_weighted_sum([-3, 0]))
println(unstable_weighted_sum([2, 0]))`,
      out: `0
1.0`,
      a: [
        "最初は1度も足さないので整数の `0`、次は `0.5 * 2` を足すので小数の `1.0` です。先ほどの `stable_weighted_sum` のように `total = 0.0` で始めると、どちらも `Float64` になります。",
        "Juliaの対話画面で `@code_warntype unstable_weighted_sum(xs)` を実行すると、`Body::` の行で返り値の型の候補を確認できます。`Union{Float64, Int64}` はこの2つの型のどちらもあり得るという意味です。候補が複数あるだけで遅いとは限りません。",
        "結果を配列に集めるとき、`results = []` で作る `Vector{Any}` には異なる型の値を入れられます。入れる型が決まっているなら `Float64[]` や `Vector{Float64}(undef, n)` を使います。",
      ],
    },
    {
      t: "列スライスの隠れたコピーを @views でゼロにする",
      b: [
        "シミュレーションやブートストラップで何度も呼ばれる内側のループでは、計算そのものより「一時配列の確保とガベージコレクション（GC）」が時間を食うことがよくあります。",
        "Juliaの `X[:, j]` は安全のため新しい配列をコピーして返します。読み取るだけなら `@views` を付けると、元の行列のメモリ領域を指す軽量な `SubArray`（ビュー）になり、コピーの割当が消えます。",
      ],
      code: `function col_range_copy(X::Matrix{Float64})
    s = 0.0
    for j in axes(X, 2)
        col = X[:, j]
        s += maximum(col) - minimum(col)
    end
    return s
end

function col_range_views(X::Matrix{Float64})
    s = 0.0
    @views for j in axes(X, 2)
        col = X[:, j]
        s += maximum(col) - minimum(col)
    end
    return s
end

X = reshape(collect(1.0:20_000.0), 500, 40)
col_range_copy(X); col_range_views(X)
println(@allocated col_range_copy(X))
println(@allocated col_range_views(X))`,
      out: `166400
0`,
      fig: {
        src: "figures/allocation-views.svg",
        alt: "500×40行列の列集約におけるヒープ割当量の比較棒グラフ。抽象型 Vector{Any} が約312.5 KiB、列コピー X[:, j] が162.5 KiB、@views X[:, j] が0 B。",
        cap: "500×40行列を1回走査するだけでも、スライスコピーは 166,400 B（162.5 KiB）を確保します。1万回反復すれば約1.6 GBの不要な割当になりますが、`@views` なら 0 B です。",
      },
      a: [
        "`axes(X, 2)` は列インデックスの範囲（`1:size(X, 2)`）を返します。1万回繰り返すモンテカルロの内側で162.5 KiBずつ捨て続けると、計算ではなくメモリ掃除（GC）を待つ時間が増えていきます。",
      ],
    },
    {
      t: "反例：事前確保バッファの使い回しで過去データを壊す事故",
      b: [
        "`rand!(rng, buf)` のように末尾に `!` がつく破壊的（in-place）関数で作業用配列 `buf` を使い回すと、乱数生成の割当も減らせます。しかし、その `buf` をそのまま `push!(history, buf)` で記録すると深刻なバグになります。",
      ],
      code: `buf = [0.0, 0.0]
bad_history = Vector{Vector{Float64}}()
for step in 1:3
    buf .= step
    push!(bad_history, buf) # 同じ配列への参照を3回入れている!
end

println(bad_history)
println(bad_history[1] === bad_history[3])`,
      out: `[[3.0, 3.0], [3.0, 3.0], [3.0, 3.0]]
true`,
      a: [
        "`push!(bad_history, buf)` は配列の中身を複製せず、「`buf` という同じ箱への参照」を追加します。そのため3回目の書き換えで1回目・2回目の記録まで `[3.0, 3.0]` に上書きされてしまいました。`@views` で作ったビューを書き換えると元の行列 `X` まで変わるのも同じ仕組みです。",
        "履歴を残すなら①集計値（平均やSEなどの不変な数値・`NamedTuple`）に変換してから保存する、または②配列ごと残す必要があるときだけ `copy(buf)` を保存します。「速いが間違った結果」は研究でもっとも危険です。最適化の前後で必ず単純な基準実装と値が一致するかテストします。",
      ],
    },
    {
      t: "多重ディスパッチで「速さと拡張性」を両立する",
      b: [
        "Juliaは位置で渡した引数の型の組み合わせからメソッドを選びます（多重ディスパッチ）。補講「多重ディスパッチ入門」で扱った数と配列に続いて、ここでは平均や中央値を求める方法ごとに型を用意します。`if kind == \"trimmed\" ...` と分岐を書く代わりに、推定手法そのものを小さな構造体（`struct`）として表すと、型安定性を保ったまま新しい手法を後から足せます。",
      ],
      code: `using Random, Statistics

abstract type LocationEstimator end
struct SampleMean <: LocationEstimator end
struct SampleMedian <: LocationEstimator end
struct TrimmedMean <: LocationEstimator
    prop::Float64
end

estimate(::SampleMean, x) = mean(x)
estimate(::SampleMedian, x) = median(x)
function estimate(est::TrimmedMean, x)
    s = sort(x)
    k = floor(Int, est.prop * length(s))
    return @views mean(s[(k + 1):(end - k)])
end

function bootstrap_se(rng, est::LocationEstimator, x; B = 1000)
    n = length(x)
    buf = Vector{Float64}(undef, n)
    stats = Vector{Float64}(undef, B)
    for b in 1:B
        for i in 1:n
            buf[i] = x[rand(rng, 1:n)]
        end
        stats[b] = estimate(est, buf)
    end
    return (value = round(estimate(est, x), digits = 1),
            se = round(std(stats), digits = 1))
end

skew_rt = [480.0, 495.0, 502.0, 510.0, 515.0, 522.0, 530.0, 540.0, 555.0, 1850.0]
for est in (SampleMean(), TrimmedMean(0.2), SampleMedian())
    println(bootstrap_se(Xoshiro(4101), est, skew_rt))
end`,
      out: `(value = 649.9, se = 127.4)
(value = 519.8, se = 79.4)
(value = 518.5, se = 38.2)`,
      a: [
        "`bootstrap_se` を1つ書くだけで、`SampleMean`・20%刈り込み平均 `TrimmedMean(0.2)`・`SampleMedian` のどれを渡してもその型専用の高速な機械語が生成されます。しかも `buf` からは毎回スカラー値 `estimate(est, buf)` だけを取り出して `stats[b]` に格納しているため、先ほどの参照共有バグも起きません。",
        "なお、数値的安定性を犠牲にするマイクロ最適化は禁物です。「確率変数と確率分布」で学んだ `log1p`・`logpdf`・Welford型の分散計算は、数ナノ秒を惜しんで単純な式へ戻してはいけません。",
      ],
    },
  ],
  ex: [
    {
      k: "choice",
      q: "`xs::Vector{Int}` を受け取る関数で、先頭を `total = 0` とし、ループ内で `if x > 0; total += 0.5 * x; end` と書いたときに起きる問題は何でしょう?",
      opts: [
        "正の要素の有無で返り値が `Int64` か `Float64` に分かれる",
        "Juliaでは整数型と浮動小数点型は自動変換されず足せないため、`MethodError` で必ず停止する",
        "負の要素が自動的に削除され、配列 `xs` が書き換わる",
      ],
      ans: 0,
      why: "`0` は `Int64`、`0.5 * x` は `Float64` なので、正の数があると、最初に足したときに `total` が小数に変わります。最初から `total = 0.0` と型を揃えることで型安定になります。",
      hint: "すべての要素が0以下のときと、正の要素があるときで、`total` の型がどうなるか比べてみましょう。",
    },
    {
      k: "fill",
      q: "行列 `X` の列スライス `X[:, j]` をコピーせず、元のメモリを参照して読み取るために付けるマクロ名を入力しましょう（`@` を含む）。",
      code: `〔?〕 for j in axes(X, 2)
    s += mean(X[:, j])
end`,
      accept: ["@views"],
      show: "@views",
      why: "`@views` を付けると範囲スライスが新しい配列を複製せず `SubArray` として参照するため、不要なヒープ割当を防げます。",
      hint: "英語の view（参照窓）の複数形に `@` が付いたマクロです。",
      placeholder: "@から始まるマクロ名",
    },
    {
      k: "tf",
      q: "Juliaの計測とメモリ管理について、それぞれ正しいか判定しましょう。",
      items: [
        {
          s: "関数を定義した直後の1回目の `@time` には、JITコンパイルの時間と割当が含まれることがある",
          a: true,
          why: "準備済みの機械語を使える場合もあります。繰り返す計算のコストは同じ型でウォームアップした後に `BenchmarkTools.@btime` などで確認します。",
        },
        {
          s: "作業用配列 `buf` をループ内で書き換えながら `push!(history, buf)` すると、各時点の独立したコピーが保存される",
          a: false,
          why: "`push!` は同じ配列への参照を追加するため、後から `buf` を書き換えると過去の要素もすべて同じ内容に変わってしまいます。スカラー要約を保存するか `copy(buf)` を使います。",
        },
        {
          s: "`@views` で作った部分配列 `v = @view X[:, 1]` の要素を書き換えても、元の行列 `X` は変化しない",
          a: false,
          why: "ビューは元の配列 `X` のメモリを共有しているため、`v[1] = 99.0` のように書き換えると `X[1, 1]` も書き換わります。",
        },
      ],
      hint: "1回目の実行で何が起きるか、そして「コピーしない参照」を書き換えたとき元データはどうなるかを考えましょう。",
    },
    {
      k: "choice",
      q: "研究コードの高速化を進める順序として、もっとも適切なものはどれでしょう?",
      opts: [
        "まず数値的に正しく読みやすい基準実装とテストを作り、計測でボトルネックを特定してから型安定性や割当を改善する",
        "最初からすべての配列を1つのグローバルなバッファにまとめ、`logpdf` も手書きの `log(pdf(...))` に置き換える",
        "コンパイル時間を省くため、関数を作らずすべてトップレベルのグローバル変数だけでループを書く",
      ],
      ans: 0,
      why: "速くても結果が変わったり桁落ちしたりしては意味がありません。基準実装との一致テストを置いたうえで、関数化・型安定化・ホットループの割当削減を計測に基づいて行います。",
      hint: "グローバル変数のループや数値安定性を壊す書き換えがどうなるかを思い出しましょう。",
    },
  ],
};
