// レッスン: グループ集計と結合 — 条件ごとの平均を求め、参加者情報を結合する
// コード例・出力は Julia 1.12.5 + DataFrames 1.8.2 + Chain 1.0.0 で実測済み(2026-07-31)
export default {
  id: "groupby-join",
  title: "グループ集計と結合",
  tag: "条件ごとの平均を求め、参加者情報を結合する",
  reflection: {
    question: "各条件で正解が5件ずつなら、3人の答えは平均に同じ重みで入りますか？",
    answer: "P01の正解は一致で2件、不一致で1件です。条件ごとの合計が同じでも、各人の件数は違います。全員を同じ重みで比べるなら、両条件の平均の差を1人ずつ求めてから3人で平均します。",
  },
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
      screen: "mean",
      rCode: `df <- read.csv("rt_data.csv")
aggregate(rt ~ cond, data = df, FUN = mean)`,
      rNote: "Rの `rt ~ cond` は、条件ごとに反応時間をまとめる指定です。`FUN = mean` で平均を求めます。dplyrなら `df |> group_by(cond) |> summarise(rt_mean = mean(rt))` と書けます。",
      b: [
        "`groupby(df, :cond)` で条件ごとに分け、`combine` で各グループを1行に要約します。`:rt => mean => :rt_mean` は「`rt` 列の平均を求めて、結果の列に `rt_mean` と名前をつける」と読みます。",
      ],
      code: `using CSV, DataFrames, Statistics
df = CSV.read("rt_data.csv", DataFrame);
gd = groupby(df, :cond);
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
        "ここからは同じ集計の別の書き方です。パッケージを追加しない場合も、次のページの集計は試せます。試すときは `]` でパッケージモードに入り、`add Chain` を実行して `julia>` に戻ります。",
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
        "各条件から不正解を1件ずつ除き、5件ずつ、計10件が残りました。不一致と一致の差は `588.44 - 508.46` で79.98ミリ秒（約80ミリ秒）です。",
        "全12試行での差は82.65ミリ秒（約83ミリ秒）でした。反応時間を報告するときは、どの試行を含めたかも書きましょう。",
      ],
    },
    {
      t: "1人ずつ差を求めても同じ結果になる？",
      optional: true,
      b: [
        "正解は両条件とも5件です。でもP01の正解は一致で2件、不一致で1件。試行をまとめて平均すると、P01の値は一致の平均に2回、不一致の平均に1回入ります。3人を同じ重みで比べてみましょう。",
        "前のページの `correct_trials` を使います。`[:id, :cond]` で参加者と条件の組ごとに平均を求め、`unstack` で1人1行にして、一致と不一致を隣に並べます。`sort!` で表をID順に並べ替え、`.-` で行ごとに引き算します。",
      ],
      code: `by_person = combine(groupby(correct_trials, [:id, :cond]),
                    :rt => mean => :avg)
paired = unstack(by_person, :id, :cond, :avg)
sort!(paired, :id)
gaps = paired.incong .- paired.cong
println(round.(gaps; digits=2))
println(round(mean(gaps); digits=2))`,
      out: `[55.05, 80.65, 104.55]
80.08`,
      rNote: "Rでも正解だけを `ok <- df[as.logical(df$correct), ]` で選びます。`m <- with(ok, tapply(rt, list(id, cond), mean))` で参加者を行、条件を列にした平均の表を作ります。`gaps <- m[, \"incong\"] - m[, \"cong\"]` のあと、`round(mean(gaps), 2)` で同じ値を確認できます。",
      a: [
        "1行目はP01、P02、P03の順に「不一致 − 一致」を求めた結果です。P01なら `560.40 - 505.35` で55.05ミリ秒です。2行目は3人分の差を平均した80.08ミリ秒です。",
        "試行ごとに数えた79.98ミリ秒と、3人を同じ重みで比べた80.08ミリ秒。今回は値が近くても、何を1件と数えるかが違います。報告例は「正解試行に限って参加者ごとに平均反応時間を比べると、不一致のほうが3人の平均で80.08ミリ秒長かった」です。",
        "ここでは全員が両条件で正解しています。片方の条件に正解がない人がいると、その人の差は計算できません。欠けた条件と人数を確かめ、どう扱うかを決めてから平均します。",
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
    {
      k: "fill",
      q: "4試行を残したまま名簿の年齢を付けたいのに、名簿にいないP03の試行が消えました。結合する関数名を直してください。",
      code: `using DataFrames
trials = DataFrame(id = ["P01", "P01", "P02", "P03"])
info = DataFrame(id = ["P01", "P02"], age = [21, 23])
joined = 〔?〕(trials, info, on = :id)
println(size(joined))`,
      initial: "innerjoin", show: "leftjoin", accept: ["leftjoin"],
      before: "(3, 2)", after: "(4, 2)",
      placeholder: "左の試行を残す結合関数",
      hint: "`innerjoin` は両方にあるIDだけを残します。左の表にある試行はすべて残す関数を使います。",
      why: "`leftjoin` はP03の行を残し、年齢だけを `missing` にします。名簿のIDが重複すると行が増えることもあります。4行のままかをまず確認します。",
    },
  ],
};
