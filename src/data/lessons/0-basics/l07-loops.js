// レッスン: くり返し — forループで自動化する
// num は書かない（セクション順+ファイル名順から自動採番される）
export default {
  id: "loops",
  title: "くり返し",
  tag: "forループで自動化する",
  reflection: {
    question: "`for t in [500, 510, 490]` の中に `println(t)` を置くと、何行表示されますか？",
    answer: "3行です。`t` に500、510、490が順に入り、`println` が毎回改行します。最後は `end` で閉じます。",
  },
  pages: [
    {
      t: "同じ処理をくり返す",
      rNote: "Rの `for (i in 1:3) { print(i) }` と同じく、`i` は1、2、3の順に変わります。Juliaでは繰り返す部分の最後に `end` を書きます。",
      b: [
        "`for` を使うと、同じ処理を何度もくり返せます。`1:3` は「1から3まで」という範囲を表します。",
      ],
      code: `for i in 1:3
    println(i)
end`,
      out: `1
2
3`,
    },
    {
      t: "print と println",
      b: [
        "`println` は表示したあとに改行し、`print` は改行しません。ちがいを見てみましょう。",
      ],
      code: `for i in 1:3
    print(i)
end`,
      out: "123",
    },
    {
      t: "配列の要素を順番に処理",
      b: [
        "配列に対しても `for` が使えます。参加者ひとりひとりのデータを順に処理する、といった場面で活躍します。",
      ],
      code: `names = ["佐藤", "鈴木", "高橋"]
for n in names
    println("$(n)さん、ご協力ありがとうございました")
end`,
      out: `佐藤さん、ご協力ありがとうございました
鈴木さん、ご協力ありがとうございました
高橋さん、ご協力ありがとうございました`,
    },
    {
      t: "くり返しで合計する",
      b: [
        "「合計を入れる変数」を用意して、くり返しながら足しこむ書き方は定番です。`total += d` は `total = total + d` の省略形です。",
      ],
      code: `data = [2, 4, 6]
total = 0
for d in data
    total += d
end
println(total)`,
      out: "12",
      fig: {
        src: "figures/loops-accumulator-trace.svg",
        alt: "forループによる配列要素の順次走査と合計変数 total への累積過程、および println と print の違い",
        cap: "左：total = 0 から始めて data = [2, 4, 6] の各要素を順に足しこみ 12 に至る推移。右：毎回改行する println(i) と横につながる print(i) の違い。",
      },
      a: [
        "この例を手元で試すときは、Juliaの対話画面（REPL）で1行ずつ入力します。同じコードをそのままファイルで実行すると、ループの中で `total` が未定義だというエラーが出ます。「Juliaを手元に入れる」で関数にまとめる方法を試します。",
        "前の結果を使って合計や連続回数を更新するとき、`for` を使うと処理の順番を追えます。Juliaは関数の中に書いたループも、データの型に合わせて最適化できます。",
      ],
    },
  ],
  ex: [
    {
      k: "choice",
      q: "このコードを実行すると何が表示されるでしょう?",
      code: `for i in 1:3
    print(i)
end`,
      opts: [
        "123",
        "1 2 3(1行ずつ改行)",
        "333",
      ],
      ans: 0,
      why: "`print` は改行しないので、123 とつながって表示されます。1行ずつにしたいときは `println` です。",
      hint: "`print` と `println` のちがいは「改行」でした。",
    },
    {
      k: "fill",
      q: "1 から 10 までの整数を順番にくり返します。空欄〔?〕に入る範囲の書き方を入力しましょう。",
      code: `for i in 〔?〕
    println(i)
end`,
      accept: ["1:10"],
      show: "1:10",
      why: "`開始:終了`（`1:10`）で範囲をつくれます。`for i in 1:10` のように使います。",
      hint: "コロン `:` で 1 と 10 をつなぐシンプルな書き方です。",
      placeholder: "開始:終了",
    },
    {
      k: "choice",
      q: "このコードを実行すると何が表示されるでしょう?",
      code: `data = [3, 5, 10]
total = 0
for d in data
    total += d
end
println(total)`,
      opts: [
        "18",
        "10",
        "3510",
      ],
      ans: 0,
      why: "3 + 5 + 10 = 18。`+=` で total に少しずつ足しこんでいます。",
      hint: "`+=` は「足して入れなおす」記号でした。",
    },
  ],
};
