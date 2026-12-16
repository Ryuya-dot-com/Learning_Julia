// レッスン: グループ集計と結合 — 条件ごとの平均を求め、参加者情報を結合する
// コード例・出力は Julia 1.12.5 + DataFrames 1.8.2 + Chain 1.0.0 で実測済み(2026-07-31)
export default {
  id: "groupby-join",
  title: "グループ集計と結合",
  tag: "条件ごとの平均を求め、参加者情報を結合する",
  pages: [
    {
      t: "一致と不一致で反応時間はどう違う？",
      b: [
        "同じ12試行を条件ごとに分けます。一致（`cong`）と不一致（`incong`）で、どちらの反応時間が長そうでしょうか。今回は正解・不正解を含む全試行を使います。",
        "「CSV.jl & DataFrames.jl 入門」で使った `rt_data.csv` に加え、下の参加者情報を同じフォルダに保存します。`pwd()` で場所を確認できます。",
      ],
      download: { path: "data/participants.csv", label: "参加者の表を保存（participants.csv）" },
    },
    {
      t: "groupby → combine: 条件ごとの平均",
      rNote: "Rの標準機能なら `aggregate(rt ~ cond, data = df, FUN = mean)`、dplyrを読み込んでいれば `df |> group_by(cond) |> summarise(rt_mean = mean(rt))` にあたります。どちらも条件ごとに1行ずつの表を返します。",
      b: [
        "`groupby(df, :cond)` で条件ごとに分け、`combine` で各グループを1行に要約します。`:rt => mean => :rt_mean` は「`rt` 列の平均を求めて、結果の列に `rt_mean` と名前をつける」と読みます。",
      ],
      code: `using CSV, DataFrames, Statistics
df = CSV.read("rt_data.csv", DataFrame)
gd = groupby(df, :cond)
println(combine(gd, :rt => mean => :rt_mean))`,
      out: `2×2 DataFrame
 Row │ cond     rt_mean
     │ String7  Float64
─────┼──────────────────
   1 │ cong     507.933
   2 │ incong   590.583
`,
      fig: {
        src: "figures/groupby-combine-leftjoin.svg",
        alt: "groupby と combine による条件別要約（Split-Apply-Combine）および leftjoin による参加者属性表の結合図",
        cap: "左：groupby(df, :cond) で条件ごとに分け、combine で平均を1行ずつに要約する。右：leftjoin(df, info, on = :id) で試行データの各行に参加者属性をつなぐ。",
      },
      a: [
        "一致は約508ミリ秒、不一致は約591ミリ秒です。差を取ると、不一致のほうが約83ミリ秒長くなりました。これはこの12試行の要約です。3人が繰り返し答えているので、独立した12人の結果とは扱えません。",
      ],
    },
    {
      t: "leftjoin: 参加者情報をつなぐ",
      rNote: "Rの `dplyr::left_join(df, info, by = \"id\")` と同じ順で2つの表を渡します。照合に使う列はJuliaでは `on = :id` と指定します。",
      b: [
        "`df` は1試行1行、参加者の表 `info` は1人1行です。`leftjoin` で、同じ `id` を持つ人の年齢とグループを各試行に付けます。`order = :left` で左の表 `df` の行の順番を保ちます。",
      ],
      code: `info = CSV.read("participants.csv", DataFrame)
joined = leftjoin(df, info, on = :id, order = :left)
println(first(joined, 3))`,
      out: `3×6 DataFrame
 Row │ id       cond     rt       correct  age     group
     │ String3  String7  Float64  Bool     Int64?  String15?
─────┼───────────────────────────────────────────────────────
   1 │ P01      cong       512.5     true      21  bilingual
   2 │ P01      cong       498.2     true      21  bilingual
   3 │ P01      incong     560.4     true      21  bilingual
`,
      a: [
        "型の末尾の `?` は、欠損を含められる印です。`count(ismissing, joined.age)` は `4` です。年齢が未記録のP03にも4試行あるためです。",
        "最初の3行はすべてP01なので同じ年齢がつきます。`size(joined)` は `(12, 6)` です。右の表で同じIDが重複すると行が増えることがあるので、結合の前後で行数を確かめます。",
      ],
    },
    {
      t: "@chain: 上から下へ読めるパイプ",
      rNote: "Rのパイプ `|>` と同じように、処理を上から順に読めます。Juliaでこの例の `@chain` を使うには、追加パッケージの `Chain` が必要です。",
      b: [
        "`@chain` は、直前の結果を次の関数の最初の引数に入れるように式を書き換えます。このように式を変換する仕組みをマクロと呼びます。",
        "ここからは同じ集計の別の書き方です。結果を確認できたら練習問題へ進んでも構いません。試すときは `]` でパッケージモードに入り、`add Chain` を実行して `julia>` に戻ります。",
      ],
      code: `using Chain
result = @chain df begin
    groupby(:cond)
    combine(:rt => mean => :rt_mean)
end
println(result)`,
      out: `2×2 DataFrame
 Row │ cond     rt_mean
     │ String7  Float64
─────┼──────────────────
   1 │ cong     507.933
   2 │ incong   590.583
`,
      a: [
        "`df` を条件別に分け、その結果を `combine` に渡します。先ほどの2行の集計表と値が一致するのを確かめてください。",
      ],
    },
    {
      t: "正解した試行だけを集計すると？",
      b: [
        "ここまでは不正解の試行も含めていました。今度は `correct` 列が `true` の行だけで、条件別の平均を求めます。元の12行の表 `df` はそのまま残します。",
        "`df.correct` は正解なら `true`、不正解なら `false` が入った列です。`df[df.correct, :]` で正解の行と、すべての列を選びます。前のページの `Chain` は使いません。",
      ],
      code: `correct_trials = df[df.correct, :]
println(size(correct_trials))
println(combine(groupby(correct_trials, :cond), :rt => mean => :rt_mean))`,
      out: `(10, 4)
2×2 DataFrame
 Row │ cond     rt_mean
     │ String7  Float64
─────┼──────────────────
   1 │ cong      508.46
   2 │ incong    588.44`,
      rNote: "同じCSVを `read.csv` で読んだら、`str(df$correct)` で型を確認します。小文字の true と false が文字列（`chr`）なら、`df$correct <- as.logical(df$correct)` で真偽値に変換します。`aggregate(rt ~ cond, data = df[df$correct, ], FUN = mean)` でJuliaと同じ平均になります。",
      a: [
        "各条件から不正解を1件ずつ除き、5件ずつ、計10件が残りました。不一致と一致の差は `588.44 - 508.46` で約80ミリ秒です。",
        "全試行での差は約83ミリ秒でした。反応時間を報告するときは、どの試行を含めたかも書きましょう。",
      ],
    },
  ],
  ex: [
    {
      k: "choice",
      q: "「条件ごとの平均」を出す正しい組み合わせはどれでしょう?",
      opts: [
        "groupby でまとめて combine で要約する",
        "select でまとめて leftjoin で要約する",
        "mean でまとめて first で要約する",
      ],
      ans: 0,
      why: "groupby(グループ化)→ combine(要約)の2段構えでした。`combine(groupby(df, :cond), :rt => mean => :rt_mean)` と1行にも書けます。",
      hint: "「まとめて、要約する」。本文の見出しになっていた2つの関数です。",
    },
    {
      k: "fill",
      q: "試行データ `df` に参加者属性表 `info` を id で合体します。空欄〔?〕に入る関数名を入力しましょう。",
      code: "〔?〕(df, info, on = :id)",
      accept: ["leftjoin"],
      show: "leftjoin",
      why: "`leftjoin` は左の表(df)の行をすべて残しつつ、右の表の情報を付け足します。",
      hint: "left(左)+ join(つなぐ)。左の表を主役にする結合です。",
      placeholder: "関数名",
    },
    {
      k: "tf",
      q: "マクロと @chain について、それぞれ正しいか判定しましょう。",
      items: [
        {
          s: "`@` で始まる命令はマクロと呼ばれる特別な命令である",
          a: true,
          why: "コードを書きかえてから実行する命令です。いまは「書き方を覚えればOK」で十分です。",
        },
        {
          s: "`@chain` のブロックでは、前の行の結果が次の行に自動で渡される",
          a: true,
          why: "だから「上から下へ」素直に読めるのでした。Rのパイプに近い感覚です。",
        },
        {
          s: "`@chain` はJulia本体に最初から入っている",
          a: false,
          why: "`Chain` というパッケージを `] add Chain` で入れると使えるようになります。",
        },
      ],
      hint: "@chain を使う前に、コード例の1行目で何をしていたか見返しましょう。",
    },
  ],
};
