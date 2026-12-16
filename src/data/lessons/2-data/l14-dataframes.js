// レッスン: CSV.jl & DataFrames.jl 入門 — 実データを表として読みこむ
// コード例・出力は Julia 1.12.5 + CSV 0.10.16 + DataFrames 1.8.2 で実測済み(2026-07-31)
// サンプルデータ: public/data/rt_data.csv (12行×4列・欠損なし)
export default {
  id: "dataframes-introduction",
  title: "CSV.jl & DataFrames.jl 入門",
  tag: "実データを表として読みこむ",
  pages: [
    {
      t: "練習用CSVを用意する",
      rNote: "Rの `getwd()` はJuliaの `pwd()`、`file.exists(\"rt_data.csv\")` は `isfile(\"rt_data.csv\")` に対応します。RとJuliaで作業フォルダが同じとは限りません。",
      b: [
        "CSVは表の値をカンマで区切って保存したファイルです。下のボタンから `rt_data.csv` を保存しましょう。練習用の表は参加者3人が4回ずつ答えた12行で、1行が1回の試行です。",
        "Juliaの対話画面で `]` を押し、`pkg>` が見えたら `add CSV DataFrames` と入力します。追加が終わったら空の入力欄で Backspace を押し、`julia>` に戻ります。",
        "`pwd()` と入力すると、Juliaが今ファイルを探すフォルダがわかります。そこにCSVを置き、下の2行を実行してください。",
      ],
      download: { path: "data/rt_data.csv", label: "反応時間の表を保存（rt_data.csv）" },
      code: `println(isfile("rt_data.csv"))
println(pwd())`,
      a: [
        "1行目が `true` なら準備完了です。`false` なら2行目のフォルダと、保存したファイル名を確認します。`rt_data (1).csv` のように名前が変わっていないかも見てください。",
        "演習ノートを使う場合は、ノートが同じデータを読み込みます。ここからの例はJuliaの対話画面で上から順に実行します。",
      ],
    },
    {
      t: "CSV.read で表になる",
      rNote: "Rで `df <- read.csv(\"rt_data.csv\")` と書く場面です。`head(df, 3)` は `first(df, 3)`、`dim(df)` は `size(df)` に対応します。RとJuliaで列の型の推測が異なる場合があります。",
      b: [
        "1行目でファイルを読む道具と表を扱う道具を読み込みます。2行目でCSVを `DataFrame`（表）として読み、`df` と名づけます。`first(df, 3)` は先頭3行を取り出します。",
      ],
      code: `using CSV, DataFrames
df = CSV.read("rt_data.csv", DataFrame)
println(first(df, 3))`,
      out: `3×4 DataFrame
 Row │ id       cond     rt       correct
     │ String3  String7  Float64  Bool
─────┼────────────────────────────────────
   1 │ P01      cong       512.5     true
   2 │ P01      cong       498.2     true
   3 │ P01      incong     560.4     true`,
      a: [
        "`size(df)` が `(12, 4)` なら12行4列です。画面には先頭3行だけを出していて、残りの行も `df` に入っています。`String3` や `Float64` は各列の値の種類です。",
        "列は左から、参加者 `id`、条件 `cond`、反応時間 `rt`（ミリ秒）、正解したかどうか `correct` です。`cong` は文字の意味と色が一致、`incong` は不一致を表します。",
      ],
    },
    {
      t: "列を選ぶ: select と「:列名」",
      rNote: "Rの `df$rt` にあたるのがJuliaの `df.rt` です。`select(df, :rt)` は1列の表を返します。数値のベクトルをそのまま使いたいときは `df.rt` を選びます。",
      b: [
        "列の名前は `:id` のようにコロンを付けて書きます。この `:名前` は「列を指す名札」の記号(シンボルと呼びます)で、DataFrames ではこの書き方が標準です。",
      ],
      code: `println(first(select(df, :id, :rt), 3))`,
      out: `3×2 DataFrame
 Row │ id       rt
     │ String3  Float64
─────┼──────────────────
   1 │ P01        512.5
   2 │ P01        498.2
   3 │ P01        560.4`,
      a: [
        "`select(df, :id, :rt)` で id と rt の2列だけの表になりました。1列だけを配列として取り出すなら `df.rt` とも書けます。",
      ],
    },
    {
      t: "行を絞りこむ",
      rNote: "欠損のないこの表では、Rの `df[df$rt > 600, ]` と同じ2行が残ります。Juliaでは行ごとに比較する `.>` と、全列を残す `:` に注目しましょう。",
      b: [
        "「600ミリ秒をこえた試行だけ」のような行の絞りこみは、「ドット記法(ブロードキャスト)」と組み合わせて書けます。",
      ],
      code: `slow = df[df.rt .> 600, :]
println(slow)`,
      out: `2×4 DataFrame
 Row │ id       cond     rt       correct
     │ String3  String7  Float64  Bool
─────┼────────────────────────────────────
   1 │ P01      incong     601.3    false
   2 │ P02      incong     624.9     true`,
      fig: {
        src: "figures/dataframe-select-subset.svg",
        alt: "DataFrameにおける列の選択（select）と条件による行の絞り込み（df[df.rt .> 600, :]）の対比図",
        cap: "左：select(df, :id, :rt) はコロン付きの列名（シンボル）で縦方向の列を選ぶ。右：df[df.rt .> 600, :]（または subset）は条件に合う横方向の行を絞りこむ。",
      },
      a: [
        "`df[行, 列]` の順です。`df.rt .> 600` は行ごとに600をこえるかを調べます。`true` になった2行を残し、カンマの後の `:` ですべての列を選びます。",
      ],
    },
  ],
  ex: [
    {
      k: "choice",
      q: "CSVファイルを読みこんで表にする関数はどれでしょう?",
      opts: ["CSV.read", "CSV.open", "read_csv"],
      ans: 0,
      why: "`CSV.read(\"ファイル名\", DataFrame)` です。第2引数の DataFrame が「表として受け取る」という指定でした。",
      hint: "パッケージ名のうしろに、英語の「読む」が続きます。",
    },
    {
      k: "fill",
      q: "読みこんだデータを「表」として受け取ります。空欄〔?〕に入る型の名前を入力しましょう。",
      code: `df = CSV.read("rt_data.csv", 〔?〕)`,
      accept: ["DataFrame"],
      show: "DataFrame",
      why: "`DataFrame` を渡すと表形式で受け取れます。パッケージ名は DataFrames(複数形)、型の名前は DataFrame(単数形)です。",
      hint: "データフレーム、を英語のまま書きます。大文字の位置に注意。",
      placeholder: "型の名前",
    },
    {
      k: "tf",
      q: "列の指定について、それぞれ正しいか判定しましょう。",
      items: [
        {
          s: "`:rt` のコロンつきの書き方は、列の名前を指す記号である",
          a: true,
          why: "「rtという列」を指す名札(シンボル)です。select や、次のレッスンの groupby でも使います。",
        },
        {
          s: "`select(df, :id, :rt)` は行を絞りこむ関数である",
          a: false,
          why: "select は「列」を選ぶ関数です。行の絞りこみは `df[条件, :]` で行います。",
        },
        {
          s: "`df.rt` と書くと rt 列を配列として取り出せる",
          a: true,
          why: "1列だけ欲しいときの近道です。だから `df.rt .> 600` のようにドット記法が使えるのでした。",
        },
      ],
      hint: "select は列、`df[条件, :]` は行。どちらを選ぶ道具だったか思い出しましょう。",
    },
    {
      k: "choice",
      q: "本文のデータで `df[df.rt .> 600, :]` を実行すると、何行の表になったでしょう?",
      opts: ["2行", "12行", "0行"],
      ans: 0,
      why: "601.3 と 624.9 の2試行だけが600ミリ秒をこえていました。条件に合う行だけが残ります。",
      hint: "本文の「行を絞りこむ」の実行結果を見返しましょう。",
    },
  ],
};
