// Rの研究用パッケージから操作を探す。片方の言語で仕上げる例には実行順を添える。
export const RESEARCH_PACKAGE_ITEMS = [
  {
    id: "read-excel",
    rPackages: ["readxl"],
    group: "表操作・入出力",
    task: "Excelのシートを指定して読む（read_excel）",
    rCode: `df <- readxl::read_excel("trials.xlsx", sheet = "trials")`,
    pyCode: `df = pd.read_excel("trials.xlsx", sheet_name="trials")`,
    juliaCode: `using XLSX, DataFrames
df = DataFrame(XLSX.readtable("trials.xlsx", "trials"))
println(size(df))
println(eltype.(eachcol(df)))`,
    pitfall: "先頭行が列名の連続した表を想定します。Juliaでは `pkg> add XLSX DataFrames` で準備します。IDの先頭の0を残すには、Excelの元のセルに文字列として保存します。表示形式だけで補った0は読み込めない場合があります。",
    lessonId: "reshape-import",
    lessonTitle: "データの整形・保存・再利用",
  },
  {
    id: "write-excel",
    rPackages: ["openxlsx"],
    group: "表操作・入出力",
    task: "集計表をExcelのシートに書く（write.xlsx）",
    rCode: `openxlsx::write.xlsx(list(summary = df), "summary.xlsx",
                     overwrite = FALSE)`,
    pyCode: `with pd.ExcelWriter("summary.xlsx", mode="w") as writer:
    df.to_excel(writer, sheet_name="summary", index=False)`,
    juliaCode: `using XLSX
XLSX.writetable("summary.xlsx", df;
    sheetname = "summary", overwrite = false)`,
    pitfall: "集計済みの表を `df` とします。RとJuliaでは同名ファイルがあると書き込みを止めます。Pythonの例は上書きします。完成したブックの書式や数式を維持したいときは、新しいファイルに出してから確認します。",
    lessonId: "batch-csv-io",
    lessonTitle: "複数CSVと分析成果物の入出力",
  },
  {
    id: "read-spss",
    rPackages: ["haven"],
    group: "表操作・入出力",
    task: "SPSSのデータを表として読む（read_sav）",
    rCode: `df <- haven::read_sav("survey.sav")
str(df)`,
    pyCode: `df = pd.read_spss("survey.sav", convert_categoricals=False)`,
    juliaCode: `using ReadStatTables, DataFrames
survey = readstat("survey.sav")
df = DataFrame(survey)
println(names(df))
println(first(df, 3))`,
    pitfall: "Juliaは `pkg> add ReadStatTables DataFrames` で準備します。Pythonではpyreadstatも使います。値ラベル、利用者が定義した欠損コード、日付の型を元のコード表と照合します。ラベル付きの値をそのまま平均できるとは限りません。",
    lessonId: "reshape-import",
    lessonTitle: "データの整形・保存・再利用",
  },
  {
    id: "clean-names",
    rPackages: ["janitor"],
    group: "表操作・入出力",
    task: "英数字の列名を小文字と下線に統一する（clean_names）",
    rCode: `df <- janitor::clean_names(df)`,
    pyCode: `df = df.rename(columns=lambda s: s.strip().lower().replace(" ", "_"))`,
    juliaCode: `using DataFrames
cleaned = rename(s -> replace(lowercase(strip(s)), " " => "_"), df)
names(cleaned)`,
    pitfall: "`RT ms` を `rt_ms` にする例です。JuliaとPythonは前後の空白、英字の大小、単語間の半角空白だけを扱います。janitorの記号処理や重複名の付け直しまで再現していません。変更後に重複する場合、Juliaの `rename` はエラーになります。",
    lessonId: "text-processing",
    lessonTitle: "文字列処理",
  },
  {
    id: "parse-dates",
    rPackages: ["lubridate"],
    group: "表操作・入出力",
    task: "日付を読み、2日付の間の日数を求める（ymd）",
    rCode: `d <- lubridate::ymd(c("2024-02-28", "2024-03-01"))
as.integer(d[2] - d[1])`,
    pyCode: `d = pd.to_datetime(["2024-02-28", "2024-03-01"], format="%Y-%m-%d")
(d[1] - d[0]).days`,
    juliaCode: `using Dates
d = Date.(["2024-02-28", "2024-03-01"], dateformat"yyyy-mm-dd")
Dates.value(d[2] - d[1])`,
    pitfall: "2024年は2月29日があるので結果は2日です。ここでは年月日の順序を決めて日付を読みます。時刻やタイムゾーンを含む経過時間には別の指定が必要です。",
    lessonId: "reshape-import",
    lessonTitle: "データの整形・保存・再利用",
  },
  {
    id: "summary-stats",
    rPackages: ["psych"],
    group: "統計・回帰・混合モデル",
    task: "有効件数・平均・標準偏差を取り出す（describe）",
    rCode: `x <- c(480, NA, 540, 510)
psych::describe(x)[, c("n", "mean", "sd")]`,
    pyCode: `x = pd.Series([480, None, 540, 510])
x.describe()[["count", "mean", "std"]]`,
    juliaCode: `using Statistics
x = [480, missing, 540, 510]
observed = collect(skipmissing(x))
(n = length(observed), avg = mean(observed), sd = std(observed))`,
    pitfall: "有効な3件の平均は510、標本標準偏差は30です。Juliaは必要な統計量だけを指定しています。標本標準偏差には少なくとも2件必要です。",
    lessonId: "descriptive-statistics",
    lessonTitle: "記述統計の深掘り",
  },
  {
    id: "skim-missing",
    rPackages: ["skimr"],
    group: "表操作・入出力",
    task: "列ごとに欠損数と記録率を確認する（skim）",
    rCode: `skimr::skim(df)`,
    pyCode: `pd.DataFrame({"missing": df.isna().sum(), "rate": df.notna().mean()})`,
    juliaCode: `using DataFrames
@assert nrow(df) > 0
counts = [count(ismissing, col) for col in eachcol(df)]
DataFrame(column = names(df), n_missing = counts,
          complete_rate = 1 .- counts ./ nrow(df))`,
    pitfall: "1行以上ある表で、skimのうち欠損数と記録率を再現します。Juliaでは `NaN`、空文字、調査独自の未回答コードは `missing` と区別されます。",
    lessonId: "dict-missing",
    lessonTitle: "辞書と欠損値",
  },
  {
    id: "paired-effect",
    rPackages: ["effectsize"],
    group: "統計・回帰・混合モデル",
    task: "対応のある2条件で差の標準偏差を使う（cohens_d）",
    rCode: `pre <- c(500, 520, 480)
post <- c(530, 570, 550)
effectsize::cohens_d(post, pre, paired = TRUE)`,
    pyCode: `import numpy as np
gap = np.array([530, 570, 550]) - np.array([500, 520, 480])
gap.mean() / gap.std(ddof=1)`,
    juliaCode: `using Statistics
pre = [500, 520, 480]
post = [530, 570, 550]
gap = post .- pre
@assert length(gap) >= 2 && std(gap) > 0
dz = mean(gap) / std(gap)`,
    pitfall: "各人の差は30、50、70です。平均50を差の標本標準偏差20で割ると dz は2.5です。順番が同じ3人を想定します。JuliaとPythonでは点推定だけを求めます。条件ごとの標準偏差を使った効果量とは区別します。",
    recipeId: "difference-ci",
    lessonId: "hypothesis-testing",
    lessonTitle: "仮説検定入門",
  },
  {
    id: "check-vif",
    rPackages: ["performance"],
    group: "統計・回帰・混合モデル",
    task: "2つの説明変数の共線性を調べる（check_collinearity）",
    rCode: `model <- lm(y ~ x + z, data = df)
performance::check_collinearity(model)`,
    pyCode: `r = df["x"].corr(df["z"])
1 / (1 - r**2)`,
    juliaCode: `using Statistics
r = cor(df.x, df.z)
vif = 1 / (1 - r^2)`,
    pitfall: "切片と2つの連続説明変数だけを含む通常の最小二乗回帰です。欠損のない同じ行を使い、どちらも分散が正で完全な相関がないとします。この例では2つの分散拡大係数（VIF）は等しく、相関から求められます。説明変数が3つ以上ある場合は、各変数を残りの変数で説明する回帰の決定係数を使います。",
    lessonId: "regression-diagnostics",
    lessonTitle: "回帰診断とVIF",
  },
  {
    id: "simulation-residuals",
    rPackages: ["DHARMa"],
    group: "統計・回帰・混合モデル",
    task: "Rで作ったシミュレーション残差をJuliaで確認する（simulateResiduals）",
    rCode: `sim <- DHARMa::simulateResiduals(model, n = 500, seed = 42)
r <- data.frame(row = seq_along(residuals(sim)), u = residuals(sim))
write.csv(r, "residuals.csv", row.names = FALSE)`,
    pyCode: `r = pd.read_csv("residuals.csv")
r["u"].quantile([0.25, 0.5, 0.75])`,
    juliaCode: `using CSV, DataFrames, Statistics
r = CSV.read("residuals.csv", DataFrame)
@assert all(0 .<= r.u .<= 1)
quantile(r.u, [0.25, 0.5, 0.75])`,
    pitfall: "先にRで対応モデルのシミュレーション残差を作ります。JuliaとPythonの担当は保存した残差の読み込みと四分位数の確認です。行番号はモデルに使った順です。元表と結合する場合はIDを引き継ぎます。四分位数だけではモデルの妥当性を判断できません。",
    lessonId: "regression-diagnostics",
    lessonTitle: "回帰診断とVIF",
  },
  {
    id: "contrast-diff",
    rPackages: ["multcomp", "emmeans"],
    group: "統計・回帰・混合モデル",
    task: "2群の平均差と標準誤差を取り出す（glht / contrast）",
    rCode: `model <- lm(rt ~ condition, data = df)
summary(multcomp::glht(model, linfct = rbind("B-A" = c(0, 1))))
grid <- emmeans::emmeans(model, ~ condition, at = list(condition = c(0, 1)))
emmeans::contrast(grid, "revpairwise")`,
    pyCode: `import statsmodels.formula.api as smf
model = smf.ols("rt ~ condition", data=df).fit()
model.t_test([0, 1])`,
    juliaCode: `using GLM
model = lm(@formula(rt ~ condition), df)
(estimate = coef(model)[2], se = stderror(model)[2])`,
    pitfall: "Aを0、Bを1とする数値列だけを含む切片付きの線形回帰です。この場合は第2係数がB−Aです。多群の同時比較、自由度、補正済みの区間は別途指定します。",
    lessonId: "contrast-coding",
    lessonTitle: "カテゴリカル変数のコーディングと計画比較",
  },
  {
    id: "ggeffects-grid",
    rPackages: ["ggeffects"],
    group: "統計・回帰・混合モデル",
    task: "連続変数を3水準に固定して確率を求める（ggpredict）",
    rCode: `ggeffects::ggpredict(model, terms = "x [-1,0,1]")`,
    pyCode: `grid = pd.DataFrame({"x": [-1, 0, 1]})
model.predict(grid)`,
    juliaCode: `using GLM, DataFrames
grid = DataFrame(x = [-1, 0, 1])
grid.probability = predict(model, grid)
grid`,
    pitfall: "`response ~ x` の二項ロジットGLMを各言語で推定した例です。JuliaとPythonは応答尺度の点予測です。確率の区間を付けたい場合は下の作図レシピでリンク尺度からの変換を確認できます。",
    recipeId: "probability-band",
    lessonId: "logistic-regression",
    lessonTitle: "ロジスティック回帰",
  },
  {
    id: "side-by-side",
    rPackages: ["modelsummary"],
    group: "統計・回帰・混合モデル",
    task: "複数の線形回帰の結果を横に並べる（modelsummary）",
    rCode: `modelsummary::modelsummary(list(m1, m2), output = "data.frame")`,
    pyCode: `from statsmodels.iolib.summary2 import summary_col
summary_col([m1, m2])`,
    juliaCode: `using RegressionTables
regtable(m1, m2; renderSettings = asciiOutput(), below_statistic = :se)`,
    pitfall: "`m1` と `m2` は同じ観測行で当てはめた線形回帰です。Juliaの例はRegressionTables.jl 0.5.10で、係数の下に標準誤差を表示します。欠損で行数が違う場合は、モデル間でデータが変わっていないか確認します。",
    lessonId: "linear-model-unification",
    lessonTitle: "t検定・ANOVA・回帰を一つのモデルで見る",
  },
  {
    id: "group-summary",
    rPackages: ["gtsummary"],
    group: "表操作・入出力",
    task: "群ごとの平均と標準偏差を表にする（tbl_summary）",
    rCode: `gtsummary::tbl_summary(df, by = cond, include = rt,
  type = list(rt ~ "continuous"), statistic = list(rt ~ "{mean} ({sd})"))`,
    pyCode: `df.groupby("cond", observed=True)["rt"].agg(["mean", "std"])`,
    juliaCode: `using DataFrames, Statistics
combine(groupby(df, :cond), :rt => mean => :avg_ms,
        :rt => std => :sd_ms)`,
    pitfall: "欠損がなく各条件2行以上の表を使います。JuliaとPythonは後から加工できる数値の表です。試行表をそのまま使うと各試行が同じ重みになります。参加者を等しく扱うときは先に個人ごとに集計します。",
    lessonId: "groupby-join",
    lessonTitle: "グループ集計と結合",
  },
  {
    id: "word-table",
    rPackages: ["flextable"],
    group: "表操作・入出力",
    task: "集計表をRでWordに仕上げる（save_as_docx）",
    rCode: `df <- readr::read_csv("summary.csv", show_col_types = FALSE)
flextable::save_as_docx(flextable::flextable(df), path = "table.docx")`,
    pyCode: `df.to_csv("summary.csv", index=False)`,
    juliaCode: `using CSV
CSV.write("summary.csv", df)`,
    pitfall: "最初にJuliaまたはPythonで小さな集計表をCSVに保存し、次に同じ場所でRのコードを実行します。Wordの表の体裁はflextableで整えます。IDの先頭の0や表示桁数を確認します。同名の出力先は上書きされます。",
    lessonId: "daily-workflow-tools",
    lessonTitle: "研究を加速するJulia実用ツールと開発習慣",
  },
  {
    id: "parallel-map",
    rPackages: ["future", "furrr"],
    group: "表操作・入出力",
    task: "複数のデータに同じ処理を並列で適用する（future_map_dbl）",
    rCode: `tables <- list(c(500, 510), c(520, 560))
run <- function() {
  old <- future::plan(future::multisession, workers = 2)
  on.exit(future::plan(old))
  furrr::future_map_dbl(tables, mean)
}
run()`,
    pyCode: `from concurrent.futures import ThreadPoolExecutor
from statistics import mean
with ThreadPoolExecutor(max_workers=2) as pool:
    results = list(pool.map(mean, [[500, 510], [520, 560]]))`,
    juliaCode: `using Statistics
samples = [[500, 510], [520, 560]]
results = zeros(length(samples))
Threads.@threads for i in eachindex(samples)
    results[i] = mean(samples[i])
end
results`,
    pitfall: "ここでは2組の数値を使います。Juliaはターミナルから `julia --threads=2` で起動します。結果は入力順で505と540です。各スレッドが別の位置に書き込みます。Rは別プロセス、JuliaとPythonの例はスレッドを使うため、メモリの共有方法は異なります。",
    lessonId: "parallel-monte-carlo",
    lessonTitle: "並列モンテカルロと乱数設計",
  },
  {
    id: "pair-plot",
    rPackages: ["ggplot2"],
    group: "可視化・機械学習・微分方程式",
    task: "同じ参加者の点を結ぶ（geom_line / group）",
    rCode: `library(ggplot2)
ggplot(df, aes(cond, avg_ms, group = id)) +
  geom_line(colour = "#116B71", alpha = 0.7) + geom_point()`,
    pyCode: `import matplotlib.pyplot as plt
for _, part in df.groupby("id"):
    part = part.sort_values("cond")
    plt.plot(part.cond, part.avg_ms, "o-", alpha=0.7, color="#116B71")`,
    juliaCode: `using CairoMakie, DataFrames
fig = Figure()
ax = Axis(fig[1, 1], xticks = ([1, 2], ["cong", "incong"]))
for person in groupby(df, :id)
    pair = sort(person, :cond)
    @assert pair.cond == ["cong", "incong"]
    scatterlines!(ax, [1, 2], pair.avg_ms; color = ("#116B71", 0.7))
end
fig`,
    pitfall: "`df` は参加者と条件の組ごとに平均が1つの表です。条件は文字列です。この例では文字順が表示順と同じです。他の条件名なら順序を指定します。1人の試行が複数ある場合は先に集計します。",
    recipeId: "paired-lines",
    lessonId: "exploratory-visualization",
    lessonTitle: "探索の可視化",
  },
  {
    id: "error-bars",
    rPackages: ["ggplot2"],
    group: "可視化・機械学習・微分方程式",
    task: "推定値と区間を重ねる（geom_errorbar）",
    rCode: `library(ggplot2)
d <- data.frame(x = 1:2, y = c(4, 7), lo = c(3, 5), hi = c(6, 8))
ggplot(d, aes(x, y)) + geom_errorbar(aes(ymin = lo, ymax = hi)) + geom_point()`,
    pyCode: `import matplotlib.pyplot as plt
plt.errorbar([1, 2], [4, 7], yerr=[[1, 2], [2, 1]], fmt="o", capsize=4)`,
    juliaCode: `using CairoMakie
fig = Figure()
ax = Axis(fig[1, 1], xticks = 1:2)
rangebars!(ax, [1, 2], [3, 5], [6, 8]; whiskerwidth = 10)
scatter!(ax, [1, 2], [4, 7])
fig`,
    pitfall: "作図用の仮の数です。`rangebars!` には下限・上限をそのまま渡します。Pythonの `yerr` は点から上下までの長さです。区間の種類と求め方は図注に書きます。",
    recipeId: "difference-ci",
    lessonId: "uncertainty-visualization",
    lessonTitle: "不確かさを論文品質で可視化",
  },
  {
    id: "axis-legend",
    rPackages: ["ggplot2"],
    group: "可視化・機械学習・微分方程式",
    task: "色・線種・軸目盛り・凡例の位置を指定する（scale_x_continuous / theme）",
    rCode: `library(ggplot2)
ggplot(df, aes(x, rt, colour = cond, linetype = cond)) +
  geom_line(alpha = 0.8) + scale_x_continuous(breaks = 1:3) +
  theme(legend.position = "bottom")`,
    pyCode: `import matplotlib.pyplot as plt
fig, ax = plt.subplots()
for name, style in zip(["A", "B"], ["-", "--"]):
    rows = df[df.cond == name].sort_values("x")
    ax.plot(rows.x, rows.rt, style, label=name, alpha=0.8)
ax.set_xticks([1, 2, 3])
ax.legend(loc="lower center")`,
    juliaCode: `using CairoMakie
fig = Figure()
ax = Axis(fig[1, 1], xticks = 1:3, ylabel = "RT (ms)")
lines!(ax, 1:3, [520, 510, 490]; label = "A", color = ("#116B71", 0.8))
lines!(ax, 1:3, [550, 540, 530]; label = "B", color = "#A5421F", linestyle = :dash)
Legend(fig[2, 1], ax; orientation = :horizontal)
fig`,
    pitfall: "Juliaでは3回分の2条件の値を直接指定しました。RとPythonでは同じ値を `x`、`rt`、`cond` の3列にした表を使います。`axislegend(ax; position = :rt)` なら軸の内側の右上に置けます。",
    recipeId: "shared-panels",
    lessonId: "makie-aog-multifacet",
    lessonTitle: "多次元・反復データの可視化設計：MakieレイアウトとAlgebraOfGraphics",
  },
  {
    id: "japanese-label",
    rPackages: ["ggplot2"],
    group: "可視化・機械学習・微分方程式",
    task: "日本語の軸ラベルに書体を指定する（theme / element_text）",
    rCode: `library(ggplot2)
ggplot(df, aes(x, rt)) + geom_point() +
  labs(y = "反応時間 (ms)") + theme(text = element_text(family = jp_family))`,
    pyCode: `from matplotlib.font_manager import FontProperties
import matplotlib.pyplot as plt
plt.scatter(df.x, df.rt)
plt.ylabel("反応時間 (ms)", fontproperties=FontProperties(fname=jp_path))`,
    juliaCode: `using CairoMakie
jp = ENV["JULIA_JP_FONT"]
fig = Figure(fonts = (regular = jp, bold = jp))
ax = Axis(fig[1, 1], ylabel = "反応時間 (ms)")
scatter!(ax, df.x, df.rt)
fig`,
    pitfall: "先にRの `jp_family` に書体名、Pythonの `jp_path` とJuliaの `ENV[\"JULIA_JP_FONT\"]` にフォントファイルのパスを設定します。レシピ5では候補の探し方も示しています。",
    recipeId: "makie-multipanel-pub",
    lessonId: "makie-aog-multifacet",
    lessonTitle: "多次元・反復データの可視化設計：MakieレイアウトとAlgebraOfGraphics",
  },
];
