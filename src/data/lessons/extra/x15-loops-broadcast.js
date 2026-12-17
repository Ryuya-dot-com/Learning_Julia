// https://docs.julialang.org/en/v1/manual/performance-tips/
// https://docs.julialang.org/en/v1/manual/functions/#man-vectorized
// https://juliaci.github.io/BenchmarkTools.jl/stable/manual/
const rt = [512.5, 498.2, 634.8, 402.1, 550.4];
const other = [512.5, 634.8, 550.4, 498.2, 402.1];

export default {
  id: "loops-broadcast",
  title: "Juliaではなぜforループを使っていいの？",
  tag: "反応時間を秒に直す例と、連続回数を数える例でドット記法と使い分ける",
  reflection: {
    question: "1人分の反応時間を秒に換算し、500ミリ秒を超えた試行が最長で何回続いたかも報告します。どこでドット記法を使い、どこでループを使いますか？",
    answer: "単位の換算は各試行だけで決まるので `rt ./ 1000` と書けます。連続回数は前の試行の結果を使うので、元のミリ秒の配列を記録順に `for` でたどり、連続回数と最長記録を更新します。",
  },
  pages: [
    {
      t: "5回の反応時間を秒に直す",
      b: [
        "配列の値を1個ずつ処理する `for` は、まとめて計算する式より遅いのでしょうか？　Juliaは関数の中のループも、入力の型に合わせて機械語に変換し、最適化できます。",
        "まず、1人が5回ボタンを押したときの反応時間（ミリ秒）を秒に直します。1個ずつ1000で割る処理は `./` でまとめて書けます。これがドット記法（ブロードキャスト）です。配列全体にまとめて演算を指定する、ベクトル化の一例です。",
        "`seconds_dot(x)` が換算用の関数です。`round.` と `digits=4` で、表示するときだけ小数第4位までに丸めます。手元で試すときは、同じJuliaの対話画面で上から順に実行してください。",
      ],
      code: `rt = [${rt.join(", ")}];
seconds_dot(x) = x ./ 1000
println(round.(seconds_dot(rt), digits=4))`,
      out: "[0.5125, 0.4982, 0.6348, 0.4021, 0.5504]",
      rNote: "Rでは数値ベクトル全体を `/` で割れます。以下のRの例も同じRの画面で順に試せます。",
      rCode: `rt <- c(${rt.join(", ")})
seconds_dot <- function(x) x / 1000
seconds_dot(rt)`,
      a: [
        "先頭の値は512.5ミリ秒から0.5125秒になりました。隣の試行が何ミリ秒だったかは、換算に影響しません。",
      ],
    },
    {
      t: "同じ換算を for で書く",
      b: [
        "最初に `similar(x, Float64)` で、入力と同じ形の配列 `out` を用意します。`Float64` は小数を扱える数値の型です。まだ中の値は決まっていません。すべての位置に計算結果を書き込みます。",
        "`eachindex(x)` は、配列の要素を読み書きするための番号を順に返します。この例では `i` が1から5まで進みます。最初の `end` でループを閉じ、`return out` で結果を返します。",
      ],
      code: `function seconds_loop(x)
    out = similar(x, Float64)
    for i in eachindex(x)
        out[i] = x[i] / 1000
    end
    return out
end
println(round.(seconds_loop(rt), digits=4))`,
      out: "[0.5125, 0.4982, 0.6348, 0.4021, 0.5504]",
      screen: "loop",
      rNote: "Rでも `numeric(length(x))` で最初に出力先を用意し、`seq_along(x)` で位置をたどれます。Rの画面で行頭に見える `+` は入力の続きを待つ印です。",
      rCode: `seconds_loop <- function(x) {
  out <- numeric(length(x))
  for (i in seq_along(x)) {
    out[i] <- x[i] / 1000
  }
  return(out)
}
seconds_loop(rt)`,
      a: [
        "出力を最初にまとめて用意することを**事前確保**といいます。何個の値を返すかが先にわかるときに使えます。ここでは `x` を書き換えず、`out` だけに書き込みました。",
      ],
    },
    {
      t: "速さを比べる前に、答えを比べる",
      b: [
        "表示した4桁だけが同じでも、細かいところで結果が違うかもしれません。`round.` を外して、両方の関数が返した5個の値がすべて等しいかを `==` で調べます。",
      ],
      code: `println(seconds_loop(rt) == seconds_dot(rt))
println(rt[1])`,
      out: `true
512.5`,
      rNote: "Rの例では `identical` で2つの結果が型も含めて一致するか確かめます。`TRUE` と出れば、どちらの書き方でも同じ数値ベクトルが得られています。",
      rCode: `identical(seconds_loop(rt), seconds_dot(rt))
rt[1]`,
      a: [
        "`true` は2通りの換算結果が一致したという意味です。元の配列 `rt` の先頭は512.5ミリ秒のままです。",
        "`seconds_loop(rt)` では、入力が `Float64` の配列だと分かるため、Juliaはループ内の割り算に使う型を推論できます。実行時に必要な機械語を作る仕組みがJITコンパイルです。",
        "ドット記法でも内部では要素ごとの計算を繰り返します。今回のように全要素に同じ式を使うなら、`x ./ 1000` と書くと計算の意図をひと目で読み取れます。",
      ],
    },
    {
      t: "「合計何回」と「何回続いた」は同じ？",
      b: [
        "同じ5個の値が別の順序で記録されたと仮定します。記録Aは先ほどの `rt`、記録Bは `other` です。500ミリ秒を超えた試行を探しましょう。500ちょうどは含めません。",
        "`.>` で各値を比べ、`count` で条件に合う個数を数えます。この表示では `1` が `true`（500超）、`0` が `false`（500以下）です。",
      ],
      code: `other = [${other.join(", ")}];
println(rt .> 500)
println(other .> 500)
println(count(rt .> 500))
println(count(other .> 500))`,
      out: `Bool[1, 0, 1, 0, 1]
Bool[1, 1, 1, 0, 0]
3
3`,
      rNote: "Rでは `sum(rt > 500)` と書けます。`TRUE` が1、`FALSE` が0として足し合わされます。",
      rCode: `other <- c(${other.join(", ")})
rt > 500
other > 500
sum(rt > 500)
sum(other > 500)`,
      fig: {
        src: "figures/loop-runs.svg",
        alt: "Aは1、3、5回目が500ミリ秒を超え、Bは1、2、3回目が超えた。両方で合計は3回だが、続き方が違う。",
        cap: "同じ3回でも、Aでは間に別の試行があり、Bでは最初の3回が連続しています。",
      },
      a: [
        "合計だけでは順序がわかりません。実際の実験では、参加者ごとに試行順を確認します。反応時間の短い順に並べたり、別の人の試行をつなげたりすると、連続回数の意味が変わります。",
      ],
    },
    {
      t: "1試行ずつ、今の回数と最長記録を追う",
      b: [
        "500ミリ秒を超えたら、今の連続回数 `current` を1増やします。500ミリ秒以下なら0に戻します。これまでの最長記録 `best` は、新しい記録が出たときだけ更新します。",
        "「1試行進める」を3回押して、記録Aと記録Bを切り替えます。次にBの4回目まで進めると、どちらの数字が0に戻るでしょう？",
      ],
      loopTrace: { rt, other, limit: 500 },
      a: [
        "記録Bの4回目は498.2ミリ秒です。ここで連続は途切れますが、最初の3回が続いた事実は残ります。",
      ],
    },
    {
      t: "前の試行の結果を使うループ",
      b: [
        "図で追った手順を関数 `longest_run` にします。`limit` は境目の値です。今回は `500` を渡します。`for t in x` で、番号を使わず反応時間を1つずつ取り出します。",
        "`current += 1` は直前の回数に1を足します。`max(best, current)` は2つの大きいほうを返します。最後に返すのは最長記録の `best` です。",
      ],
      code: `function longest_run(x, limit)
    current = 0
    best = 0
    for t in x
        if t > limit
            current += 1
            best = max(best, current)
        else
            current = 0
        end
    end
    return best
end
println(longest_run(rt, 500))
println(longest_run(other, 500))`,
      out: `1
3`,
      rNote: "Rでも同じ手順を `for` と `if` で表せます。ここでは、2つの言語で同じ順序の値を読み、同じ条件で回数を更新していることを確認しましょう。",
      rCode: `longest_run <- function(x, limit) {
  current <- 0
  best <- 0
  for (t in x) {
    if (t > limit) {
      current <- current + 1
      best <- max(best, current)
    } else {
      current <- 0
    }
  }
  return(best)
}
longest_run(rt, 500)
longest_run(other, 500)`,
      a: [
        "Aは最長1回、Bは最長3回です。前の試行までの結果を持ち越す処理では、何をいつ更新するかを `for` の中に順に書くと追いやすくなります。",
      ],
    },
    {
      t: "5万件の単位換算を測ってみる",
      optional: true,
      b: [
        "ここでは最初の2つの換算関数を比べます。`rt`、`seconds_loop`、`seconds_dot` を作ったJuliaで試してください。追加パッケージが必要なので、画面例だけを読んでもかまいません。",
        "`BenchmarkTools` を初めて使う場合は `]` でパッケージモードに入り、`add BenchmarkTools` を実行します。入力欄が空のときに Backspace を押して `julia>` に戻ります。",
        "`repeat` で5個の値を1万組並べます。計測用に同じ記録を複製したもので、参加者や観測数が増えたわけではありません。`true` で一致を確認し、2つの `@btime` の行を比べます。行末の `;` で5万件の結果の表示を省きます。",
      ],
      code: `using BenchmarkTools
many_rt = repeat(rt, 10_000);
println(seconds_loop(many_rt) == seconds_dot(many_rt))
@btime seconds_loop($many_rt);
@btime seconds_dot($many_rt);`,
      screen: "loop-time",
      a: [
        "`@btime` は一度実行してコンパイルなどの準備を済ませた後で繰り返し測り、最小の計測値を表示します。`$many_rt` は入力を計測前に渡す書き方です。どちらも結果の配列を作る時間を含み、入力の作成や画面表示は含みません。",
        "この例ではどちらも約7.4マイクロ秒（`μs`、100万分の1秒が1マイクロ秒）で、新たに確保したメモリも同じ約400 KiBでした。時間や割り当て量は環境や入力、処理によって変わります。",
        "初回の待ち時間を知りたいときは、補講「Juliaはなぜ速い？」の `@time` の例で、最初の呼び出しも含めて確かめましょう。",
      ],
    },
  ],
  ex: [
    {
      k: "fill",
      afterPage: "同じ換算を for で書く",
      q: "配列 `x` の要素を読み書きできる番号を順に取り出します。空欄に入る関数名は？",
      code: `out = similar(x, Float64)
for i in 〔?〕(x)
    out[i] = x[i] / 1000
end`,
      accept: ["eachindex", "keys"],
      show: "eachindex",
      hint: "「それぞれの」を表す each と「添字」を表す index をつなげます。",
      why: "`eachindex(x)` なら、この配列で使える番号を順にたどれます。",
      placeholder: "関数名",
    },
    {
      k: "choice",
      afterPage: "速さを比べる前に、答えを比べる",
      q: "2つの単位換算が今回の入力で同じ答えを返すか、どう確かめますか？",
      opts: ["小数第4位まで表示し、先頭の値を見比べる", "丸める前の配列全体を比べる", "2つの関数の実行時間を比べる"],
      ans: 1,
      hint: "画面に出ている桁の先や、2個目以降の値にも注目します。",
      why: "どちらも各値に同じ割り算をしています。今回は `seconds_loop(rt) == seconds_dot(rt)` で全要素を確かめられます。",
    },
    {
      k: "choice",
      afterPage: "前の試行の結果を使うループ",
      q: "500ミリ秒を超えた試行の連続回数を調べます。最後の試行を読んだ時点の `current` と `best` は？",
      code: "x = [510, 520, 500, 530]",
      opts: ["今は1回、最長2回", "今は3回、最長3回", "今は4回、最長4回"],
      ans: 0,
      hint: "3回目はちょうど500です。条件は `t > 500` です。",
      why: "最初の2回は続き、3回目で `current` が0に戻ります。最後は連続回数が1になり、`best` は2のままです。",
    },
    {
      k: "choice",
      afterPage: "5万件の単位換算を測ってみる",
      q: "新しい分析で、前の試行までの結果を使って次の値を決めます。最初に試す書き方として適切なのはどれでしょう？",
      opts: ["いつも最速になるはずなので、必ずドット記法にする", "一度だけ手元で測り、最短の時間が出た式を採用する", "関数の中に for で更新手順を書き、小さな例で検算する"],
      ans: 2,
      hint: "1つ前の結果をどこに残し、いつ書き換えると読みやすいでしょう？",
      why: "順序が大切な処理は、状態を更新する手順を追って確かめます。速さが問題になったら、同じ入力と出力条件で測ります。",
    },
  ],
};
