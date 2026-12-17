// Rのパッケージから探せる対訳。各例で使う表やモデルの前提はカード内に添える。
export const R_PACKAGE_ITEMS = [
  {
    id: "gamm-gap",
    rPackages: ["mgcv"],
    group: "統計・回帰・混合モデル",
    task: "GAMMの予測から試行ごとの条件差を求める（predict.gam）",
    download: { path: "data/gamm-grid.csv", label: "予測表を保存（gamm-grid.csv）" },
    rCode: `g <- read.csv("gamm-grid.csv")
round((g$b - g$a)[c(5, 50)], 1)`,
    pyCode: `import pandas as pd
g = pd.read_csv("gamm-grid.csv")
(g.b - g.a).iloc[[4, 49]].round(1)`,
    juliaCode: `using CSV, DataFrames
g = CSV.read("gamm-grid.csv", DataFrame)
round.((g.b .- g.a)[[5, 50]], digits = 1)`,
    pitfall: "補講24のR実習で mgcv の predict.gam から作った表を3言語で読みます。試行番号順の60行です。参加者のずれを0にした予測のB−Aは、第5試行で−38.4 ms、第50試行で−2.4 msです。Pythonの iloc は0から数えます。",
    lessonId: "gamm-curves",
    lessonTitle: "GAM・GAMMで反応時間の曲線を比べる",
  },
  {
    id: "tidy-pipeline",
    rPackages: ["dplyr", "readr"],
    download: { path: "data/rt_data.csv", label: "練習用CSVを保存（rt_data.csv）" },
    group: "表操作・入出力",
    task: "正解試行を選び、条件別に要約する（TidierData.jl）",
    rCode: `df <- readr::read_csv("rt_data.csv", show_col_types = FALSE)
df |>
  dplyr::filter(correct) |>
  dplyr::group_by(cond) |>
  dplyr::summarise(avg_ms = mean(rt))`,
    pyCode: `import pandas as pd
df = pd.read_csv("rt_data.csv")
df.loc[df["correct"]].groupby("cond", as_index=False).agg(avg_ms=("rt", "mean"))`,
    juliaCode: `using CSV, DataFrames, TidierData, Statistics
df = CSV.read("rt_data.csv", DataFrame)
@chain df begin
    @filter(correct)
    @group_by(cond)
    @summarize(avg_ms = mean(rt))
end`,
    pitfall: "CSVを保存したフォルダで実行します。初回のパッケージ導入は補講21で説明しています。`@chain` は上から順に読みます。参加者別の平均も残すには `@group_by(id, cond)` とします。",
    lessonId: "tidyverse-julia",
    lessonTitle: "Rのdplyr・tidyrからJuliaの表操作へ",
  },
  {
    id: "rename-column",
    rPackages: ["dplyr"],
    group: "表操作・入出力",
    task: "単位が伝わる列名に変更する（rename）",
    rCode: `dplyr::rename(df, rt_ms = rt)`,
    pyCode: `df.rename(columns={"rt": "rt_ms"})`,
    juliaCode: `using DataFrames
rename(df, :rt => :rt_ms)`,
    pitfall: "Rは `新しい名前 = 古い名前`、Juliaは `古い名前 => 新しい名前` です。`rename` は新しい表を返します。値の単位自体は変わりません。",
    lessonId: "readable-julia",
    lessonTitle: "AIが書いた集計コードを読んで直す",
  },
  {
    id: "arrange-rows",
    rPackages: ["dplyr"],
    group: "表操作・入出力",
    task: "参加者ごとに反応時間の長い順に並べる（arrange）",
    rCode: `dplyr::arrange(df, id, dplyr::desc(rt))`,
    pyCode: `df.sort_values(["id", "rt"], ascending=[True, False])`,
    juliaCode: `using DataFrames
sort(df, [:id, order(:rt, rev = true)])`,
    pitfall: "`rev = true` を時間の列だけに指定します。`sort!` は元の表の並びも変えます。試行順に戻すなら、先に試行番号を残します。",
    lessonId: "tidyverse-julia",
    lessonTitle: "Rのdplyr・tidyrからJuliaの表操作へ",
  },
  {
    id: "count-rows",
    rPackages: ["dplyr"],
    group: "表操作・入出力",
    task: "参加者と条件の組ごとに試行を数える（count）",
    rCode: `dplyr::count(df, id, cond, name = 'n')`,
    pyCode: `df.groupby(["id", "cond"], dropna=False, observed=True).size().reset_index(name="n")`,
    juliaCode: `using DataFrames
combine(groupby(df, [:id, :cond]), nrow => :n)`,
    pitfall: "`nrow` は行数を数えます。時間が欠けた行も1行です。表に存在しない組は自動的に0件の行としては現れません。",
    lessonId: "tidyverse-julia",
    lessonTitle: "Rのdplyr・tidyrからJuliaの表操作へ",
  },
  {
    id: "distinct-keys",
    rPackages: ["dplyr"],
    group: "表操作・入出力",
    task: "表にある参加者と条件の組を一覧にする（distinct）",
    rCode: `dplyr::distinct(df, id, cond)`,
    pyCode: `df[["id", "cond"]].drop_duplicates()`,
    juliaCode: `using DataFrames
unique(select(df, :id, :cond))`,
    pitfall: "先に2列だけを選びます。`unique(df, [:id, :cond])` は他の列も残し、各組の最初の行を採用します。",
    lessonId: "readable-julia",
    lessonTitle: "AIが書いた集計コードを読んで直す",
  },
  {
    id: "across-means",
    rPackages: ["dplyr"],
    group: "表操作・入出力",
    task: "複数の列に同じ関数を使う（across）",
    rCode: `dplyr::summarise(df, dplyr::across(c(pre, post), mean))`,
    pyCode: `df[["pre", "post"]].mean(skipna=False).to_frame().T`,
    juliaCode: `using DataFrames, Statistics
combine(df, [:pre, :post] .=> mean; renamecols = false)`,
    pitfall: "`pre` と `post` の平均を1行に並べます。`.=>` のドットで各列に関数を指定し、`renamecols = false` で元の列名を使います。",
    lessonId: "groupby-join",
    lessonTitle: "グループ集計と結合",
  },
  {
    id: "anti-join",
    rPackages: ["dplyr"],
    group: "表操作・入出力",
    task: "名簿にないIDの試行を探す（anti_join）",
    rCode: `dplyr::anti_join(trials, info, by = 'id', na_matches = 'never')`,
    pyCode: `trials[~trials["id"].isin(info["id"].dropna())]`,
    juliaCode: `using DataFrames
antijoin(trials, info; on = :id, matchmissing = :notequal)`,
    pitfall: "`trials` を試行表、`info` を名簿とします。IDの欠損は照合しない例です。返るのは名簿と対応しない試行で、同じIDが複数回現れることがあります。",
    lessonId: "groupby-join",
    lessonTitle: "グループ集計と結合",
  },
  {
    id: "drop-na",
    rPackages: ["tidyr"],
    group: "表操作・入出力",
    task: "指定した列に欠損がある行を除いた表を作る（drop_na）",
    rCode: `tidyr::drop_na(df, rt)`,
    pyCode: `df.dropna(subset=["rt"])`,
    juliaCode: `using DataFrames
dropmissing(df, :rt)`,
    pitfall: "判定に使う列を指定します。年齢の欠損だけで試行を除くことはありません。Juliaの `NaN` は `missing` と区別されます。",
    lessonId: "dict-missing",
    lessonTitle: "辞書と欠損値",
  },
  {
    id: "unite-keys",
    rPackages: ["tidyr"],
    group: "表操作・入出力",
    task: "参加者と条件を表示用の文字列にまとめる（unite）",
    rCode: `tidyr::unite(df, label, id, cond, sep = "_", remove = FALSE)`,
    pyCode: `df.assign(label=df["id"].astype(str) + "_" + df["cond"].astype(str))`,
    juliaCode: `using DataFrames
transform(df, [:id, :cond] =>
    ByRow((id, cond) -> string(id, "_", cond)) => :label)`,
    pitfall: "`P01_cong` のような表示名を作ります。元のIDと条件は残します。区切り文字を含む値があると復元しにくいので、集計には元の2列を使えます。",
    lessonId: "readable-julia",
    lessonTitle: "AIが書いた集計コードを読んで直す",
  },
  {
    id: "detect-label",
    rPackages: ["stringr"],
    group: "表操作・入出力",
    task: "文字列の先頭がPで直後が数字の行を探す（str_detect）",
    rCode: `stringr::str_detect(df$id, "^P[0-9]")`,
    pyCode: `df["id"].str.contains(r"^P[0-9]")`,
    juliaCode: `occursin.(r"^P[0-9]", df.id)`,
    pitfall: "`^` は先頭、`[0-9]` は半角数字1文字です。ドットは各IDに適用する印です。欠損のない文字列の列を想定しています。",
    lessonId: "text-processing",
    lessonTitle: "文字列処理",
  },
  {
    id: "map-numeric",
    rPackages: ["purrr"],
    group: "表操作・入出力",
    task: "表のリストから各表の平均を取り出す（map_dbl）",
    rCode: `purrr::map_dbl(tables, function(d) mean(d$rt))`,
    pyCode: `[d["rt"].mean(skipna=False) for d in tables]`,
    juliaCode: `using Statistics
map(d -> mean(d.rt), tables)`,
    pitfall: "`tables` は各要素が表の配列です。Juliaの `map` は結果から要素の型を決めます。列名と、欠損がある場合に平均がどうなるかを確認します。",
    lessonId: "batch-csv-io",
    lessonTitle: "複数CSVと分析成果物の入出力",
  },
  {
    id: "factor-order",
    rPackages: ["forcats"],
    group: "表操作・入出力",
    task: "カテゴリの表示順をそろえる（fct_relevel）",
    rCode: `forcats::fct_relevel(factor(df$cond), "incong")`,
    pyCode: `pd.Categorical(df["cond"], categories=["incong", "cong"])`,
    juliaCode: `using CategoricalArrays
condition = categorical(String.(df.cond))
levels!(condition, ["incong", "cong"])`,
    pitfall: "練習表の2水準を指定します。`levels!` は水準の順序を変えます。回帰でどの水準と比べるかは `DummyCoding(base = \"incong\")` などで明記できます。",
    lessonId: "contrast-coding",
    lessonTitle: "カテゴリカル変数のコーディングと計画比較",
  },
  {
    id: "coef-table",
    rPackages: ["broom"],
    group: "統計・回帰・混合モデル",
    task: "回帰係数と標準誤差を表に取り出す（tidy）",
    rCode: `broom::tidy(model)`,
    pyCode: `pd.DataFrame({"estimate": model.params, "se": model.bse})`,
    juliaCode: `using GLM, DataFrames
DataFrame(coeftable(model))`,
    pitfall: "各言語で当てはめた線形回帰を `model` とします。出力の列名は違います。係数の順序と参照水準を確かめてから、推定値と標準誤差を照合します。",
    lessonId: "linear-model-unification",
    lessonTitle: "t検定・ANOVA・回帰を一つのモデルで見る",
  },
  {
    id: "estimated-means",
    rPackages: ["emmeans"],
    group: "統計・回帰・混合モデル",
    task: "2条件の調整平均を指定した年齢で求める（emmeans）",
    rCode: `emmeans::emmeans(model, ~ condition,
  at = list(condition = c(0, 1), age = 30))`,
    pyCode: `grid = pd.DataFrame({"condition": [0, 1], "age": [30, 30]})
model.predict(grid)`,
    juliaCode: `using Effects
design = Dict(:condition => [0, 1], :age => [30])
emmeans(model; levels = design, ci_level = 0.95)`,
    pitfall: "`rt ~ condition + age` の線形回帰で、条件は数値の0と1です。年齢を30に固定します。Pythonの例は式で推定したモデルの点予測のみです。区間の自由度や比較の補正は別途確認します。",
    lessonId: "mixed-models",
    lessonTitle: "within／betweenデザインと混合効果モデル",
  },
  {
    id: "sjplot-pred",
    rPackages: ["sjPlot"],
    group: "統計・回帰・混合モデル",
    task: "二項モデルの予測確率を描く（plot_model）",
    rCode: `sjPlot::plot_model(model, type = "pred",
  terms = "condition [0,1]")`,
    pyCode: `grid = pd.DataFrame({"condition": [0, 1]})
plt.scatter(grid.condition, model.predict(grid))`,
    juliaCode: `using Effects, CairoMakie
grid = effects(Dict(:condition => [0, 1]), model;
               invlink = AutoInvLink())
scatter(grid.condition, grid.response;
        axis = (xlabel = "Condition", ylabel = "Probability"))`,
    pitfall: "`response ~ condition` の二項ロジットモデルで、条件は数値の0と1です。JuliaとPythonは点だけを描きます。補講20ではランダム切片を含む場合の対象と、区間の付け方を扱います。",
    lessonId: "glmm-predictions",
    lessonTitle: "sjPlotから学ぶGLMMの予測プロットと周辺効果",
  },
  {
    id: "sjplot-table",
    rPackages: ["sjPlot", "lme4"],
    group: "統計・回帰・混合モデル",
    task: "混合モデルの固定効果と分散を確認する（tab_model）",
    rCode: `sjPlot::tab_model(model)`,
    pyCode: `print(model.summary())
print(model.cov_re)`,
    juliaCode: `using DataFrames, MixedModels
fixed = DataFrame(coeftable(model))
println(fixed)
println(VarCorr(model))`,
    pitfall: "各言語で推定した線形混合モデルを使います。Rの整形済みの表に含まれる固定効果とランダム効果の情報をJuliaで別々に取り出します。PythonはstatsmodelsのMixedLMを想定しています。",
    lessonId: "mixed-models",
    lessonTitle: "within／betweenデザインと混合効果モデル",
  },
  {
    id: "avg-comparisons",
    rPackages: ["marginaleffects"],
    group: "統計・回帰・混合モデル",
    task: "全員の条件を入れ替え、予測確率の差を平均する（avg_comparisons）",
    rCode: `marginaleffects::avg_comparisons(model, newdata = df,
  variables = list(condition = c(0, 1)), type = "response")`,
    pyCode: `(model.predict(df.assign(condition=1)) -
 model.predict(df.assign(condition=0))).mean()`,
    juliaCode: `using GLM, Statistics
condition_0, condition_1 = copy(df), copy(df)
condition_0.condition .= 0
condition_1.condition .= 1
mean(predict(model, condition_1) .- predict(model, condition_0))`,
    pitfall: "`response ~ condition + age` の二項ロジスティック回帰です。欠損のない同じ行を使い、年齢を各行の値に保ちます。JuliaとPythonは点推定のみです。反復測定で行を等しく重みづけると、記録の多い人が重くなります。",
    lessonId: "glmm-predictions",
    lessonTitle: "sjPlotから学ぶGLMMの予測プロットと周辺効果",
  },
  {
    id: "save-plot",
    recipeId: "makie-multipanel-pub",
    rPackages: ["ggplot2"],
    group: "可視化・機械学習・微分方程式",
    task: "散布図をファイルに保存する（ggsave）",
    rCode: `p <- ggplot2::ggplot(df, ggplot2::aes(x, rt)) +
  ggplot2::geom_point()
ggplot2::ggsave("rt.pdf", plot = p)`,
    pyCode: `fig, ax = plt.subplots()
ax.scatter(df.x, df.rt)
fig.savefig("rt.pdf")`,
    juliaCode: `using CairoMakie
fig = scatter(df.x, df.rt;
    axis = (xlabel = "x", ylabel = "RT (ms)"))
save("rt.pdf", fig)`,
    pitfall: "横軸の `x` と反応時間 `rt` が入った表を使います。保存したい図を指定します。作業フォルダはJuliaの `pwd()` で確認できます。同名のファイルがあると上書きされます。",
    lessonId: "exploratory-visualization",
    lessonTitle: "探索の可視化",
  },
  {
    id: "restore-env",
    rPackages: ["renv"],
    group: "表操作・入出力",
    task: "共同研究者と同じ依存パッケージを用意する（restore）",
    rCode: `renv::restore()`,
    pyCode: `python -m pip install -r requirements.txt`,
    juliaCode: `import Pkg
Pkg.activate(".")
Pkg.instantiate()`,
    pitfall: "Juliaでは配布された `Project.toml` と `Manifest.toml` のあるフォルダで実行します。Rは `renv.lock` を使います。Pythonの例は仮想環境のターミナルで実行し、固定される版はファイルの記載によります。",
    lessonId: "reproducible-research-project",
    lessonTitle: "再現可能な研究プロジェクト",
  },
];
