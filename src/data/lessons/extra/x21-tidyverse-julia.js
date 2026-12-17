// https://tidierorg.github.io/TidierData.jl/latest/
// https://dataframes.juliadata.org/stable/man/comparisons/
// https://dplyr.tidyverse.org/reference/
// https://tidyr.tidyverse.org/reference/pivot_wider.html
export default {
  id: "tidyverse-julia",
  title: "Rのdplyr・tidyrからJuliaの表操作へ",
  tag: "TidierData.jlで試行を絞り、参加者ごとの条件差を作る",
  reflection: {
    question: "1人1行にしたいのに、参加者が何度も出てきました。どの表の、どの列から確認しますか？",
    answer: "横持ちにする直前の表を見ます。参加者と条件の組が一つずつになっているか、試行番号などの余分な列を残していないか確認します。値を一つに決められないときは、何を集計するかに戻ります。",
  },
  pages: [
    {
      t: "12試行から3人の表を作る",
      b: [
        "3人が文字と色の一致・不一致の2条件に答えました。正解した試行について、参加者ごとに「不一致の平均 − 一致の平均」を求めます。ゴールは1人1行の表です。",
        "Rのtidyverseで `dplyr` や `tidyr` を使う方には、処理を上から順に書ける `TidierData.jl` が便利です。Rの `readr::read_csv` に対応する読み込みには `CSV.read`、表には `DataFrames.jl` のデータフレームを使います。最後に同じ集計を2通りの書き方で比べます。",
        "手元で動かす場合は下のCSVを新しいフォルダに保存します。そのフォルダでJuliaを起動し、`julia>` で `import Pkg; Pkg.activate(\".\"); Pkg.add([\"CSV\", \"DataFrames\", \"TidierData\"])` を実行します。次回は同じ場所で `import Pkg; Pkg.activate(\".\")` とします。",
        "同じJuliaでコードを上から実行します。`size` は行数と列数、`propertynames` は列の名前を返します。",
      ],
      download: { path: "data/rt_data.csv", label: "反応時間の表を保存（rt_data.csv）" },
      code: `using CSV, DataFrames, Statistics, TidierData
trials = CSV.read("rt_data.csv", DataFrame)
println(size(trials))
println(propertynames(trials))`,
      out: `(12, 4)
[:id, :cond, :rt, :correct]`,
      rCode: `library(dplyr)
library(tidyr)
trials <- readr::read_csv("rt_data.csv", show_col_types = FALSE)
dim(trials)
names(trials)`,
      rNote: "Rも同じフォルダで上から実行します。初回はRのコンソールで `install.packages(c(\"readr\", \"dplyr\", \"tidyr\"))` と入力します。`readr` が `correct` 列を真偽値として読み込みます。",
      a: ["1行は1試行です。`id` は参加者、`cond` は条件、`rt` は反応時間（ミリ秒）、`correct` は正解なら `true` です。"],
    },
    {
      t: "行を選ぶ、列を選ぶ、列を作る",
      b: [
        "`@chain` は直前の表を次の処理に渡します。`begin` から `end` までの行を、上から順に読みます。`@` で始まる命令は、書いた式をJuliaの処理に変換するマクロです。",
        "`@filter` は正解の行だけを残し、`@select` は使う3列を選びます。`@mutate` は元のミリ秒の列を残して、秒に直した `rt_s` を追加します。",
      ],
      code: `correct_trials = @chain trials begin
    @filter(correct)
    @select(id, cond, rt)
    @mutate(rt_s = rt / 1000)
end
println(size(correct_trials))
println((correct_trials.rt[1], correct_trials.rt_s[1]))`,
      out: `(10, 4)
(512.5, 0.5125)`,
      rCode: `correct_trials <- trials |>
  filter(correct) |>
  select(id, cond, rt) |>
  mutate(rt_s = rt / 1000)
dim(correct_trials)
c(correct_trials$rt[1], correct_trials$rt_s[1])`,
      rNote: "Rの `|>` でつなぐ3操作に対応します。どちらも元の `trials` は12行のままです。",
      a: ["正解した10試行が残りました。最初の行は512.5ミリ秒、つまり0.5125秒です。`@mutate` の中ではこの割り算が各要素に適用されます。通常のJuliaで列を要素ごとに割る書き方は `trials.rt ./ 1000` です。"],
    },
    {
      t: "参加者と条件の組ごとに平均する",
      b: [
        "`@group_by(id, cond)` で参加者と条件の組に分けます。`@summarize` で組ごとに平均を1つ求めます。`@ungroup()` で残ったグループ分けを解除し、`@arrange` で参加者、条件の順に並べます。",
        "この表には全員が両条件で正解した試行があります。結果は何行になるでしょうか？",
      ],
      code: `means = @chain correct_trials begin
    @group_by(id, cond)
    @summarize(avg_ms = mean(rt))
    @ungroup()
    @arrange(id, cond)
end
println(size(means))
println(round.(means.avg_ms, digits = 2))`,
      out: `(6, 3)
[505.35, 560.4, 525.9, 606.55, 479.8, 584.35]`,
      rCode: `means <- correct_trials |>
  group_by(id, cond) |>
  summarise(avg_ms = mean(rt), .groups = "drop") |>
  arrange(id, cond)
dim(means)
means$avg_ms`,
      rNote: "Rは `summarise` の `.groups = \"drop\"` でグループ分けを解除します。Juliaの例では `@summarize` と書き、`@ungroup()` で解除しています。",
      a: ["3人 × 2条件で6行です。先頭の2つがP01の一致（`cong`）と不一致（`incong`）の平均です。条件だけで分けると、誰の値だったかが集計表から消えます。"],
      fig: {
        src: "figures/tidy-rows.svg",
        alt: "12試行から正解の10試行を選び、参加者と条件ごとの6行に集計してから、3人の表に並べ替える。",
        cap: "行を選ぶ操作と、1行の意味を変える操作を区別します。6行を3行にするときには、条件名を列名に使います。",
      },
    },
    {
      t: "条件を横に並べて差を求める",
      b: [
        "横持ちとは、ここでは1人につき1行を使い、2つの条件を別々の列に並べる形です。`@pivot_wider` の `names_from` は列名の元、`values_from` は表の中に入れる値を選びます。",
        "`id` が行を区別する列として残ります。`@mutate` で同じ人の2つの平均を引きます。",
      ],
      code: `by_person = @chain means begin
    @pivot_wider(names_from = cond, values_from = avg_ms)
    @mutate(gap_ms = incong - cong)
    @arrange(id)
end
println(size(by_person))
println(round.(by_person.gap_ms, digits = 2))`,
      out: `(3, 4)
[55.05, 80.65, 104.55]`,
      rCode: `by_person <- means |>
  pivot_wider(names_from = cond, values_from = avg_ms) |>
  mutate(gap_ms = incong - cong) |>
  arrange(id)
dim(by_person)
round(by_person$gap_ms, 2)`,
      rNote: "Rでも `pivot_wider` の前に、参加者と条件の組ごとに値が一つか確認します。複数の試行をそのまま渡すと、1つのセルに複数の値が入ることがあります。",
      a: ["P01は560.40 − 505.35で55.05ミリ秒です。P02、P03も不一致のほうが長くなっています。平均を計算する前に `@pivot_wider` を使うと、1人の同じ条件に入れる値が複数残ります。"],
    },
    {
      t: "DataFrames.jlで同じ6行を確かめる",
      b: [
        "別のJuliaコードで `groupby` と `combine` を見たら、どの操作に当たるでしょうか。元の表から6行の平均表を作り直し、行の順序をそろえて `means` と比較します。",
      ],
      code: `groups = groupby(trials[trials.correct, :], [:id, :cond])
summary_ms = combine(groups, :rt => mean => :avg_ms)
sort!(summary_ms, [:id, :cond])
println(summary_ms == means)`,
      out: `true`,
      rNote: "`group_by` に対応するのが `groupby`、この例の `summarise` に対応するのが `combine` です。元の行数を保って平均を付けたいときは、Rではグループごとの `mutate`、DataFrames.jlでは `transform` が使えます。",
      a: ["`:rt => mean => :avg_ms` は「rt列の平均をavg_ms列に入れる」という指定です。この表では両方の書き方で列名、行順、値まで一致しました。", "別の操作を探すときは「逆引き・レシピ」でRの関数名を入力してください。例えば `left_join` なら、参加者情報を付ける書き方と、行の順番を保つ方法が見つかります。"],
    },
  ],
  ex: [
    {
      k: "choice", afterPage: "行を選ぶ、列を選ぶ、列を作る",
      q: "10行の表から3列を選び、新しい列を1つ追加します。結果は？",
      opts: ["10行4列", "4行10列", "3行4列"], ans: 0,
      hint: "この2操作は行をまとめますか？",
      why: "列を選んだ後も1行は1試行です。10行のまま、3列から4列に増えます。",
    },
    {
      k: "fill", afterPage: "参加者と条件の組ごとに平均する",
      q: "参加者と条件の組ごとに分けます。空欄に入る列名は？",
      code: "@group_by(id, 〔?〕)", show: "cond", accept: ["cond"], placeholder: "条件の列名",
      hint: "一致・不一致が記録された列を選びます。",
      why: "`cond` は条件の列です。`id` と合わせて6組を区別できます。",
    },
    {
      k: "choice", afterPage: "条件を横に並べて差を求める",
      q: "列名を cong と incong にして、各セルに平均時間を入れるには？",
      opts: ["names_from = id, values_from = avg_ms", "names_from = cond, values_from = avg_ms", "names_from = avg_ms, values_from = cond"], ans: 1,
      hint: "新しい列の名前は、どの列に入っていますか？",
      why: "列名の元は条件名、値の元は平均時間です。参加者のIDが各行を区別します。",
    },
    {
      k: "choice", afterPage: "DataFrames.jlで同じ6行を確かめる",
      q: "6組を平均値1つずつにまとめるDataFrames.jlの関数は？",
      opts: ["transform", "sort!", "combine"], ans: 2,
      hint: "並べ替えや、元の行に列を追加する操作と区別しましょう。",
      why: "この例では `combine` に各組につき1つの値を返す `mean` を渡しています。",
    },
    {
      k: "fill",
      afterPage: "DataFrames.jlで同じ6行を確かめる",
      q: "参加者ごとの正解試行の平均を1人1行で保存したいのに、10行あります。平均を各試行に追加しているマクロを直してください。",
      code: `using CSV, DataFrames, Statistics, TidierData
trials = CSV.read("rt_data.csv", DataFrame)
by_person = @chain trials begin
    @filter(correct)
    @group_by(id)
    〔?〕(avg_ms = mean(rt))
    @ungroup()
end
println(size(by_person))`,
      trials: true,
      initial: "@mutate", show: "@summarize", accept: ["@summarize", "@summarise"],
      before: "(10, 5)", after: "(3, 2)",
      placeholder: "集計に使うマクロ名",
      hint: "Rで `group_by(id)` の後に `summarise` を使う場面です。マクロ名の先頭に `@` を付けます。",
      why: "`@mutate` では平均が元の10行に繰り返し並びます。`@summarize` で参加者ごとに1つの値を返すと、3人分の3行になり、残る列は `id` と `avg_ms` です。",
    },
  ],
};
