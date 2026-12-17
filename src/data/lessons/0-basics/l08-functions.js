// レッスン: 関数 — 処理に名前をつける
// num は書かない（セクション順+ファイル名順から自動採番される）
export default {
  id: "functions",
  title: "関数",
  tag: "処理に名前をつける",
  reflection: {
    question: "何度もミリ秒を秒に直すとき、1行の関数にするとどう書けますか？",
    answer: "`seconds(ms) = ms / 1000` と定義します。`seconds(500)` なら0.5が返るので、続きの計算にも使えます。",
  },
  pages: [
    {
      t: "処理をまとめて名前をつける",
      rNote: "Rの `greet <- function(name) { ... }` に対応する書き方は `function greet(name)` です。最後を `end` で閉じます。呼び出し方は両方とも `greet(\"田中\")` です。",
      b: [
        "よく使う処理は関数(かんすう)としてまとめ、名前をつけて何度でも呼び出せます。`function` で始めて `end` で閉じます。",
      ],
      code: `function greet(name)
    println("こんにちは、$(name)さん!")
end

greet("田中")
greet("伊藤")`,
      out: `こんにちは、田中さん!
こんにちは、伊藤さん!`,
    },
    {
      t: "値を返す(return)",
      b: [
        "計算結果を呼び出し元に返すには `return` を使います。返ってきた値は、変数に入れたり表示したりできます。",
      ],
      code: `function double(x)
    return 2 * x
end

println(double(5))`,
      out: "10",
    },
    {
      t: "1行で書ける短縮形",
      b: [
        "短い関数は、数学の式のように1行で書けます。Juliaらしいスッキリした書き方です。",
      ],
      code: `f(x) = x^2 + 1
println(f(3))`,
      out: "10",
      a: [
        "同じ名前の関数に、数を受け取る定義と配列を受け取る定義を用意することもできます。補講「多重ディスパッチ入門」で、反応時間の差を例に試せます。",
      ],
      fig: {
        src: "figures/functions-input-return-curve.svg",
        alt: "関数の引数・returnによる値の返却と1行短縮形 f(x) = x^2 + 1 の対応図",
        cap: "左：引数を受け取って return で計算結果を返し、double(double(3)) のように入れ子でつなげる仕組み。右：1行短縮形 f(x) = x^2 + 1 の入出力対応。",
      },
    },
  ],
  ex: [
    {
      k: "fill",
      q: "関数の定義を始めるキーワードを入力しましょう。",
      code: `〔?〕 greet(name)
    println(name)
end`,
      accept: [
        "function",
      ],
      show: "function",
      why: "`function 名前(受け取る変数)` で始めて、`end` で閉じるのが基本の形です(関数に渡す値を「引数(ひきすう)」と呼びます)。",
      hint: "英語で「関数」を意味する単語、そのままです。",
      placeholder: "キーワード",
    },
    {
      k: "choice",
      q: "このコードを実行すると何が表示されるでしょう?",
      code: `f(x) = x + 3
println(f(7))`,
      opts: [
        "10",
        "73",
        "x + 3",
      ],
      ans: 0,
      why: "`f(7)` は x に 7 を入れて計算するので、7 + 3 = 10 です。",
      hint: "x のところに 7 を当てはめてみましょう。",
    },
    {
      k: "choice",
      q: "`double(x) = 2 * x` のとき、`double(double(3))` の結果はどれでしょう?",
      opts: [
        "12",
        "6",
        "9",
      ],
      ans: 0,
      why: "内側から計算します。`double(3)` が 6、その 6 を使って `double(6)` が 12 です。",
      hint: "まずカッコの内側の `double(3)` から計算してみましょう。",
    },
    {
      k: "fill",
      q: "関数に何を渡しても最初の例と同じ答えになります。引数の名前を使い、どの反応時間でもミリ秒から秒に直せるようにしてください。",
      code: `function seconds(ms)
    return 〔?〕 / 1000
end
println(seconds(500))
println(seconds(750))`,
      initial: "500", show: "ms", accept: ["ms"],
      before: "0.5\n0.5", after: "0.5\n0.75",
      placeholder: "関数が受け取る値の名前",
      hint: "関数の丸かっこの中で、受け取った値に付けた名前を探します。",
      why: "`500` を `ms` に変えると、呼び出すたびに渡した値を使えます。例が500だけだと誤りを見落とします。名前を `seconds` と `ms` にすると変換の向きも読めます。",
    },
  ],
};
