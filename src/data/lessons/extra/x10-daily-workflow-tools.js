// 補講10: 研究を加速するJulia実用ツールと開発習慣
// 検証環境: Julia 1.12 / Test / Statistics / Printf (Revise・BenchmarkTools・PrettyTables・Quarto・Unitful併記)
export default {
  id: "daily-workflow-tools",
  title: "研究を加速するJulia実用ツールと開発習慣",
  tag: "Reviseで関数を試し、Testで検算し、BenchmarkToolsで時間を測る",
  reflection: {
    question: "関数を初めて動かしたときだけ時間がかかりました。繰り返し使うときの速さをどう測りますか？",
    answer: "同じ型の入力で一度実行したあと、複数回測ります。初回にはコンパイルの時間も含まれ得るので、起動からの時間と分けて記録します。",
  },
  pages: [
    {
      t: "最初の結果を待つ時間（TTFX）とRevise.jlの使い方",
      b: [
        "ファイルを1行直すたびに `julia run.jl` を実行すると、毎回Juliaを起動し、パッケージを読み込みます。最初の結果を得るまでの時間（Time to First X、TTFX）には、必要なJITコンパイルの時間も含まれます。事前コンパイルされた機械語を再利用できる場合もあります。",
        "関数を試しながら直すときは、Juliaの対話画面を開いたままにします。ここでは `Revise.jl` を使って、ファイルに保存した関数の変更を取り込みます。変更後の初回には、再びコンパイルが必要なことがあります。",
        "例として、作業フォルダに `analysis.jl` を作り、`gap(x, y) = x - y` と書いて保存します。`Revise` が未導入なら、先にパッケージモードで `add Revise` を実行します。次は `julia>` での操作です。",
      ],
      code: `using Revise
includet("analysis.jl")
gap(580, 500)`,
      out: "80",
      fig: {
        src: "figures/workflow-revise-test-loop.svg",
        alt: "仮の所要時間で関数を10回試す例。毎回起動すると計142秒、同じ対話画面で修正を取り込むと計約16.7秒。最後に新しい環境で再実行する。",
        cap: "図の秒数は説明のための仮定です。毎回14.2秒かけて起動からやり直す場合と、初回の後は変更の反映と計算に毎回0.28秒かかる場合を比べています。",
      },
      a: [
        "`analysis.jl` を `gap(x, y) = (x - y) / 1000` に変えて保存し、同じ対話画面で `gap(580, 500)` だけをもう一度実行してください。差を秒に換算した `0.08` が返れば、変更が反映されています。",
        "`includet` の末尾の `t` は追跡を表します。既定では関数定義の変更が対象で、ファイル内の集計や保存の処理がすべて自動で再実行されるわけではありません。",
        "最終結果は新しいJuliaでも確かめます。例えば実行用の `run.jl` があるプロジェクトなら、ターミナルから `julia --startup-file=no --project=. run.jl` と実行し、対話中に残った変数や起動時の設定ファイル `startup.jl` に依存していないか確かめます。",
      ],
    },
    {
      t: "研究コードが「いつの間にか壊れる」のを防ぐ標準 Test",
      b: [
        "前処理の関数を少し書き換えた拍子に、「欠損値 `missing` が混じると落ちるようになった」「除外閾値の不等号 `<` と `<=` が入れ替わった」といった静かなバグはどんな研究者にも起こります。目視確認だけに頼らず、Julia本体に最初から同梱されている標準ライブラリ **`Test`（`@testset` / `@test` / `@test_throws`）** で5〜10行の「自動検算」を添えておきましょう。",
        "まず手計算できるデータで、件数と平均、標準誤差を確かめます。小数の計算には丸め誤差があるため、`isapprox` で差が小さいか調べます。さらに `@test_throws` で、有効な試行が0件のときに想定したエラーが出るか確かめます。",
      ],
      code: `using Test, Statistics

function clean_rt_summary(xs; min_ms = 150.0, max_ms = 3000.0)
    valid = [Float64(x) for x in skipmissing(xs) if min_ms <= x <= max_ms]
    isempty(valid) && throw(ArgumentError("有効な試行が0件です"))
    m = mean(valid)
    se = length(valid) > 1 ? std(valid) / sqrt(length(valid)) : 0.0
    return (n = length(valid), mean = m, se = se)
end

raw = [480, missing, 520, 95, 530, 4100, 490]
s = clean_rt_summary(raw)
ts = @testset "RT要約の自動検算" begin
    @test s.n == 4
    @test isapprox(s.mean, 505.0; atol = 1e-10)
    @test isapprox(s.se, std([480.0, 520.0, 530.0, 490.0]) / 2.0; atol = 1e-10)
    @test_throws ArgumentError clean_rt_summary([missing, 80, 5000])
end
println((n = s.n, mean = round(s.mean, digits = 1), se = round(s.se, digits = 2), passed = ts.n_passed))`,
      out: `Test Summary: | Pass  Total  Time
RT要約の自動検算 |    4      4  0.0s
(n = 4, mean = 505.0, se = 11.9, passed = 4)`,
      a: [
        "`95 ms`（早押し）、`4100 ms`（タイムアウト）、`missing` を除くと、4件の平均は505ミリ秒です。`Pass` と `Total` がともに4なので、4項目すべてが通りました。`0.0s` は表示桁数の範囲で丸めた時間です。",
        "さらに、関数を実行する前に型の不一致を調べたいときは `JET.jl` の `@report_call`、自作パッケージの定義や依存関係を調べたいときは `Aqua.jl` が使えます。",
      ],
    },
    {
      t: "短い計算を何度も測る：BenchmarkToolsの @btime",
      b: [
        "5個の数の平均はすぐに求まります。`@time` で1回ずつ測ると、計測自体の処理やほかの作業の影響を受けて、秒数が大きく変わることがあります。",
        "準備が済んだ後の計算を繰り返し測るには、`BenchmarkTools.jl` の `@btime` を使えます。未導入ならパッケージモードで `add BenchmarkTools` を実行し、`julia>` に戻って次を試します。",
        "`$rt` の `$` は補間の印です。対話画面で作った変数 `rt` の値を計測の前に渡し、グローバル変数を探す時間が混ざるのを避けます。ここでは配列を作る時間も測定の外です。",
      ],
      code: `using BenchmarkTools
mean_rt(x) = sum(x) / length(x)
rt = [512.5, 498.2, 634.8, 402.1, 550.4]
avg = @btime mean_rt($rt);
println(avg)`,
      out: `  4.583 ns (0 allocations: 0 bytes)
519.6`,
      a: [
        "この環境での最小の計測値は `4.583 ns` でした。`ns` はナノ秒（10億分の1秒）です。`519.6` は反応時間の平均（ミリ秒）です。所要時間やメモリ割当は環境により変わります。",
        "最小値は、ほかの処理に邪魔されにくかったときの目安です。普段どのくらいかかるかを見るなら、`trial = @benchmark mean_rt($rt)` で測定結果の分布を表示し、中央値（median）と最小値（min）を比べましょう。",
      ],
    },
    {
      t: "集計した数値から表を作り、QuartoでHTMLにする",
      b: [
        "集計する行を変えたら、本文と表の数値をどうそろえますか。Juliaで集計した値をそのまま原稿に埋め込むと、分析をやり直すたびに本文や表も更新できます。",
        "まずは `julia>` で、2群の要約を表にしてみましょう。各行の値は群の名前、人数、平均反応時間、標準誤差の順です。`@sprintf` は数値を指定した桁数の文字列にします。`%.1f` なら小数第1位、`%.2f` なら小数第2位まで表示します。",
      ],
      code: `using Printf

rows = [("統制群", 24, 524.21, 16.64), ("介入群", 24, 506.13, 16.41)]
md_lines = ["| 条件 | n | 平均 (ms) | SE (ms) |", "| :--- | ---: | ---: | ---: |"]
for (cond, n, m, se) in rows
    push!(md_lines, @sprintf("| %s | %d | %.1f | %.2f |", cond, n, m, se))
end
println(join(md_lines, "\\n"))`,
      out: `| 条件 | n | 平均 (ms) | SE (ms) |
| :--- | ---: | ---: | ---: |
| 統制群 | 24 | 524.2 | 16.64 |
| 介入群 | 24 | 506.1 | 16.41 |`,
      rNote: "R MarkdownでRの計算結果を文章に埋め込んだことがあれば、Quartoの原稿で `{julia}` と書いたコードの区画を探しましょう。`#| output: asis` は、出力した表の記号をそのままMarkdownとして読ませる指定です。",
      a: [
        "`|` が列の境目を示すMarkdown形式の表です。`SE` は標準誤差です。列が多い場合は `PrettyTables.jl` などで表の書式を整えることもできます。",
        "実習では、反応時間を記録したCSVから表と図を作ります。Quartoは `report.qmd` の文章とJuliaの実行結果をまとめ、ブラウザで読める `report.html` を作ります。ターミナルで実行するコマンドは `quarto render report.qmd --to html` です。",
      ],
      reportGuide: true,
    },
    {
      t: "多重ディスパッチのご褒美：物理単位（Unitful）と不確かさの自動伝播",
      b: [
        "最後に、「他の言語にはなかなかないJuliaならではの便利さ」を体験しましょう。Juliaの標準関数（`sum` や `mean` など）は特定の数値型に縛られず汎用的に書かれています。そのため、**「値と標準誤差のペア」や「ミリ秒 `ms`・秒 `s` などの物理単位」を表す型** を渡すだけで、既存の関数を1行も書き換えずに単位換算や誤差伝播が自動で動きます。",
        "実務では物理単位の取り違え（例：`500 ms` に誤って `0.2` 秒をそのまま足して `500.2` にしてしまう事故）を型エラーで防ぐ **`Unitful.jl`** や、1次テイラー展開の誤差伝播を自動計算する **`Measurements.jl`** が使われます。その仕組みがたった数行の多重ディスパッチで動くことを確かめましょう！",
      ],
      code: `using Statistics

# 値と標準誤差を持つ最小の不確かさ型（Measurements.jl の基本原理）
struct Uncertain <: Real
    val::Float64
    err::Float64
end
Base.:+(a::Uncertain, b::Uncertain) = Uncertain(a.val + b.val, hypot(a.err, b.err))
Base.:-(a::Uncertain, b::Uncertain) = Uncertain(a.val - b.val, hypot(a.err, b.err))
Base.:/(a::Uncertain, c::Real)      = Uncertain(a.val / c, abs(a.err / c))

pre_u  = Uncertain(524.2, 3.1)
post_u = Uncertain(506.1, 2.9)
diff_u = post_u - pre_u
# Statistics.mean を一切書き換えていないのに、そのまま Uncertain 配列の平均と誤差伝播が動く!
avg_u  = mean([pre_u, post_u])
println((diff = (round(diff_u.val, digits = 1), round(diff_u.err, digits = 2)),
         avg  = (round(avg_u.val, digits = 2),  round(avg_u.err, digits = 2))))

# Unitful.jl なら単位換算と次元不一致の検出も自動:
# using Unitful
# 500u"ms" + 0.25u"s"   # => 750.0 ms (自動で単位を揃えて加算)
# 500u"ms" + 10u"Hz"    # => DimensionError (時間と周波数の誤加算を即座に阻止!)`,
      out: `(diff = (-18.1, 4.24), avg = (515.15, 2.12))`,
      a: [
        "`Statistics.mean` の中身を一度も触っていないのに、`+` と `/` を定義しただけで平均 `515.15` と合成誤差 `√(3.1² + 2.9²) / 2 = 2.12` が自動計算されました（なお相関のある推定量同士では共分散項も考慮します——`Measurements.jl` は同一変数の自己相関まで追跡します）。なお、アプリのヘッダや目次にある **「逆引き・レシピ」** 画面では、R・Pythonからの対訳辞典と目的別スタータースクリプトをいつでも検索・コピーできます。",
      ],
    },
  ],
  ex: [
    {
      k: "choice",
      q: "分析関数を何度も修正し、最後に新しい環境でも結果を再現できるか確かめたいとき、どの手順を選びますか？",
      opts: [
        "毎回Juliaを起動し直し、最後は途中の変数が残った対話画面で実行する",
        "作業中はReviseを使い、最後は新しいJuliaで最初から実行する",
        "作業中も最終確認でも、同じ対話画面で修正した関数だけを実行する",
      ],
      ans: 1,
      why: "作業中は起動の繰り返しを省けます。新しいJuliaでの最終確認では、途中で用意した変数に依存していないかも調べられます。",
      hint: "「普段の試行錯誤の速さ」と「他人の環境でも同じ結果が出る再現性」をどう両立するかを考えます。",
    },
    {
      k: "fill",
      q: "`Revise.jl` を使って、`analysis.jl` 内の関数定義を「ファイル保存のたびに自動追跡・更新される」状態で読み込む関数名を入力しましょう（通常の `include` に追跡の1文字が付きます）。",
      code: `using Revise
〔?〕("analysis.jl")`,
      accept: ["includet"],
      show: "includet",
      why: "`includet`（include and track）を使うと、指定したファイルを編集・保存するたびに `Revise` が差分を検知してREPL上のメソッド定義を自動更新します。",
      hint: "`include` の末尾に track（追跡）の頭文字 `t` を付けた関数名です。",
      placeholder: "関数名",
    },
    {
      k: "tf",
      q: "`Test` 標準ライブラリ、`BenchmarkTools.@btime`、および論文表の自動出力について、正しいか判定しましょう。",
      items: [
        {
          s: "`BenchmarkTools.@btime` でREPL上の変数 `x` を渡して関数 `f` を計測するときは、グローバル変数の型不安定な参照コストが混ざらないよう `@btime f($x)` と `$` で補間する",
          a: true,
          why: "`$x` で計測の前に値を渡します。REPLのグローバル変数を計測のたびに参照する影響を減らせます。",
        },
        {
          s: "浮動小数点数の計算結果を `@test` で検証するときは、丸め誤差を考慮せず常に厳密等価 `==` だけを使うべきであり、`isapprox` は使ってはならない",
          a: false,
          why: "`Float64` の演算順序による微小な丸め差で偽陽性エラーにならないよう、連続量の比較には許容誤差を明示した `isapprox(actual, expected; atol = 1e-8)` を使うのが定石です。",
        },
        {
          s: "コンソールに表示された平均値や標準誤差を手作業でWordやLaTeXの表に打ち直すより、スクリプトから直接 `.md` / `.tex` / `.csv` の表ファイルを書き出すほうが、前処理変更時の転記ミスを防げる",
          a: true,
          why: "集計コードから表ファイルを直接出力すれば、除外基準やモデルの再実行と同時に表の数値も一括更新され、手作業での見落としや桁取り違えを構造的に防げます。",
        },
      ],
      hint: "`@btime` の `$` 補間、`Float64` の丸め誤差、および再分析時の表更新の手順を確認します。",
    },
    {
      k: "choice",
      q: "`Unitful.jl` や `Measurements.jl` のようなパッケージが、`Statistics.mean` などの既存パッケージの関数を書き換えなくてもそのまま単位換算や誤差伝播を実行できる理由として正しいものはどれでしょう?",
      opts: [
        "Juliaの関数が引数を文字列に変換して正規表現で計算しているから",
        "Juliaの汎用関数が特定の `Float64` 型に縛られず書かれており、`+` や `/` などの基本演算を新しい数値型に対して多重ディスパッチで定義すればそのまま合成できるから",
        "Juliaが実行時にインターネット経由で外部サーバへ計算を委託しているから",
        "単位や誤差の情報は最初の1ステップで自動的に捨てられてただの `Int64` になるから",
      ],
      ans: 1,
      why: "汎用的な型制約（ダックタイピング／抽象型 `Real` など）と多重ディスパッチの組み合わせにより、基本演算を定義した独自型を既存アルゴリズムへそのまま流し込めるのがJuliaの大きな強みです。",
      hint: "5ページ目で `Uncertain <: Real` に `+`, `-`, `/` だけを定義したときになぜ `mean` が動いたかを思い出します。",
    },
  ],
};
