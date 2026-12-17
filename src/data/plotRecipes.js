// https://docs.makie.org/stable/explanations/figure.html
// 各 .jl は単独で動くよう、入力チェックと書き出しもスクリプトに含める。
const trials = `trials = CSV.read("rt_data.csv", DataFrame)
@assert all(completecases(trials, [:id, :cond, :rt, :correct]))
@assert eltype(trials.correct) <: Bool && all(isfinite, trials.rt)
@assert Set(trials.cond) == Set(["cong", "incong"])

# 試行を平均してから、同じ参加者の2条件を横に並べる
function paired_means(data)
    groups = groupby(data, [:id, :cond])
    means = combine(groups, :rt => mean => :avg_ms)
    wide = unstack(means, :id, :cond, :avg_ms)
    @assert Set(wide.id) == Set(trials.id)
    @assert all(completecases(wide, [:cong, :incong]))
    return sort(wide, :id)
end

people = paired_means(trials[trials.correct, :])`;

const exportsFor = (stem, table) => `# PDFの1単位を1ポイントにそろえ、同じ幅で300 ppi相当のPNGも作る
save("${stem}.pdf", fig; pt_per_unit = 1)
save("${stem}.png", fig; px_per_unit = 300 / 72)
CSV.write("${stem}.csv", ${table})`;

export const PLOT_RECIPES = [
  {
    id: "paired-lines",
    title: "11. 同じ人の2条件を線で結ぶ",
    subtitle: "3人の正解試行を集計し、点の形と線で対応を示します。横軸は条件、縦軸はミリ秒です。",
    filename: "starter_11_paired_lines.jl",
    pkgCmd: "pkg> add CSV DataFrames CairoMakie",
    lessonId: "exploratory-visualization",
    lessonTitle: "探索の可視化",
    relatedLessonIds: ["tidyverse-julia", "groupby-join"],
    figure: {
      stem: "paired_lines", trials: true,
      alt: "正解試行の個人平均を結んだ3本の線。全員で一致条件より不一致条件の反応時間が長い。",
      caption: "各線が1人です。P03は一致条件で最も速く、2条件の差は最も大きくなりました。",
      edit: "色は `ink`、線の太さは `linewidth`、点の形は `marker` で変えられます。`xticks` で数値の1と2に条件名を表示します。",
    },
    checklist: [
      "参加者と条件の組ごとに平均を1つ作り、同じIDの2点を結びます。",
      "両条件の値がそろわない人がいると処理は止まります。何人分を描けるか集計表に戻って確認します。",
      "公開用データでは参加者のラベルが個人を特定できる情報を含んでいないか確認します。",
    ],
    code: `using CSV, DataFrames, Statistics, CairoMakie

${trials}

ink = "#116B71"
fig = Figure(size = (360, 240), fontsize = 11)
ax = Axis(fig[1, 1], ylabel = "Mean RT (ms)",
    xticks = ([1, 2], ["Congruent", "Incongruent"]),
    xgridvisible = false, title = "Correct trials")
hidespines!(ax, :t, :r)
xlims!(ax, 0.8, 2.42)
for row in eachrow(people)
    lines!(ax, [1, 2], [row.cong, row.incong]; color = (ink, 0.7), linewidth = 1.5)
    text!(ax, 2.06, row.incong; text = string(row.id), align = (:left, :center))
end
scatter!(ax, fill(1, nrow(people)), people.cong;
    marker = :circle, color = :white, strokecolor = ink, strokewidth = 1.6)
scatter!(ax, fill(2, nrow(people)), people.incong; marker = :diamond, color = ink)

${exportsFor("paired_lines", "people")}`,
  },
  {
    id: "difference-ci",
    title: "12. 個人ごとの差と平均差の95%信頼区間を重ねる",
    subtitle: "対応のある2条件の差を1人ずつ求め、平均と区間を同じ軸に描きます。",
    filename: "starter_12_difference_ci.jl",
    pkgCmd: "pkg> add CSV DataFrames Distributions CairoMakie",
    lessonId: "uncertainty-visualization",
    lessonTitle: "不確かさを論文品質で可視化",
    relatedLessonIds: ["hypothesis-testing", "groupby-join"],
    figure: {
      stem: "difference_ci", trials: true,
      alt: "不一致から一致を引いた個人差が55.05、80.65、104.55ミリ秒。平均は約80.08ミリ秒で、横線は平均差の95%信頼区間。",
      caption: "丸は参加者ごとの差、ひし形はその平均です。横線は3人の差からt分布で求めた平均差の95%信頼区間です。3人だけの計算例では区間が広くなります。",
      edit: "`rangebars!` に下限と上限を渡し、`direction = :x` で横に引きます。`vlines!` は差が0の位置に引いた基準線です。",
    },
    checklist: [
      "差は不一致から一致を引きます。逆に引くと符号と区間の向きが変わります。",
      "標準誤差の分母には独立な参加者数の平方根を使います。参加者間の独立性と差の分布を確認します。",
      "区間は母平均差の推定に伴う不確かさを表します。個々の参加者が入る範囲とは異なります。",
    ],
    code: `using CSV, DataFrames, Statistics, Distributions, CairoMakie

${trials}

gap_ms = people.incong .- people.cong
n = length(gap_ms)
@assert n >= 2
avg_ms = mean(gap_ms)
half_width = quantile(TDist(n - 1), 0.975) * std(gap_ms) / sqrt(n)
lo, hi = avg_ms - half_width, avg_ms + half_width
labels = ["Mean"; reverse(string.(people.id))]
rows = DataFrame(label = labels, gap_ms = [avg_ms; reverse(gap_ms)],
    low_ms = [lo; fill(missing, n)], high_ms = [hi; fill(missing, n)])

fig = Figure(size = (360, 216), fontsize = 11)
ax = Axis(fig[1, 1], yticks = (1:n+1, labels),
    xlabel = "Incongruent − congruent (ms)",
    title = "Paired differences and 95% CI", ygridvisible = false)
hidespines!(ax, :t, :r)
ylims!(ax, 0.4, n + 1.6)
vlines!(ax, [0]; color = :gray40, linestyle = :dash)
scatter!(ax, gap_ms, n+1:-1:2; color = "#116B71", markersize = 9)
rangebars!(ax, [1], [lo], [hi]; direction = :x, color = :black, whiskerwidth = 9)
scatter!(ax, [avg_ms], [1]; color = "#A5421F", marker = :diamond, markersize = 15)

${exportsFor("difference_ci", "rows")}`,
  },
  {
    id: "shared-panels",
    title: "13. 正解のみと全試行を共通の軸で比べる",
    subtitle: "2枚の図の目盛りをそろえ、色と形を使い分けた共通の凡例を置きます。",
    filename: "starter_13_shared_panels.jl",
    pkgCmd: "pkg> add CSV DataFrames CairoMakie",
    lessonId: "makie-aog-multifacet",
    lessonTitle: "多次元・反復データの可視化設計：MakieレイアウトとAlgebraOfGraphics",
    relatedLessonIds: ["exploratory-visualization", "tidyverse-julia"],
    figure: {
      stem: "shared_panels", trials: true,
      alt: "同じ横軸を使った2パネル。誤答を含めると、P01の不一致とP03の一致の平均だけが変化し、P02は変わらない。",
      caption: "左は正解のみ、右は全試行です。誤答が1つずつあったP01の不一致とP03の一致に注目すると、点が動いた理由を元のCSVで確かめられます。",
      edit: "`linkxaxes!` で横軸を共有します。`fig[2, 1:2]` の凡例は2列分の幅を使います。白黒で印刷するときは丸と三角で条件を見分けられます。",
    },
    checklist: [
      "左右で同じ参加者が同じ高さに並ぶことを確かめます。",
      "条件の色・形と軸の範囲をそろえます。人数が多い場合は図の高さも広げます。",
      "どの試行を含めたかを見出しや図注に残します。2つの図には同じ3人が含まれます。",
    ],
    code: `using CSV, DataFrames, Statistics, CairoMakie

${trials}
everyone = paired_means(trials)
@assert people.id == everyone.id
rows = vcat(people, everyone; source = :trials => ["correct", "all"])
y = 1:nrow(people)
ticks = (y, string.(people.id))

fig = Figure(size = (504, 216), fontsize = 10)
left = Axis(fig[1, 1], title = "A   Correct trials", yticks = ticks,
    xlabel = "Mean RT (ms)")
right = Axis(fig[1, 2], title = "B   All trials", yticks = ticks,
    xlabel = "Mean RT (ms)")
linkxaxes!(left, right)
for (axis, data) in [(left, people), (right, everyone)]
    hidespines!(axis, :t, :r)
    ylims!(axis, nrow(data) + 0.5, 0.5)
    for i in y
        lines!(axis, [data.cong[i], data.incong[i]], [i, i]; color = :gray70)
    end
    scatter!(axis, data.cong, y; label = "Congruent",
        color = "#116B71", marker = :circle, markersize = 9)
    scatter!(axis, data.incong, y; label = "Incongruent",
        color = "#A5421F", marker = :utriangle, markersize = 10)
end
Legend(fig[2, 1:2], left; orientation = :horizontal, framevisible = false)

${exportsFor("shared_panels", "rows")}`,
  },
  {
    id: "probability-band",
    title: "14. 二項回帰の予測確率と95%信頼帯を描く",
    subtitle: "5つの水準で観測した成功割合と、二項ロジットモデルから予測した曲線を重ねます。",
    filename: "starter_14_probability_band.jl",
    pkgCmd: "pkg> add CSV DataFrames GLM Distributions CairoMakie",
    lessonId: "logistic-regression",
    lessonTitle: "ロジスティック回帰",
    relatedLessonIds: ["glmm-predictions", "uncertainty-visualization"],
    figure: {
      stem: "probability_band", trials: false,
      alt: "説明変数が−2から2へ上がるにつれて成功確率が上昇する予測曲線。5つの丸が観測割合で、淡い帯が各点の95%信頼区間。",
      caption: "丸は各水準で独立な20試行の成功割合、実線はモデルの予測です。帯は各点での平均成功確率の95%信頼区間です。曲線全体を同時に覆う区間や、次の1試行の予測区間とは異なります。",
      edit: "`band!` の色の2番目の値が不透明度です。帯、線、点の順に重ねます。縦軸は確率が取り得る0から1にそろえます。",
    },
    checklist: [
      "ここでは反復測定のない二項GLMを使います。GLMMなら誰の予測か、ランダム効果をどう扱うかも決めます。",
      "切片と傾きの共分散を含めてロジット上で区間を作り、両端を確率に戻します。",
      "観測した範囲内で描きます。帯は大標本近似による点ごとのWald区間です。",
    ],
    code: `using CSV, DataFrames, GLM, Distributions, CairoMakie

# 水準ごとに20試行。実験の仕組みを説明するための架空のデータ
observed = DataFrame(x = -2:2, hits = [3, 5, 9, 15, 16])
observed.rate = observed.hits ./ 20
model = glm(@formula(rate ~ x), observed, Binomial(), LogitLink();
            wts = fill(20.0, nrow(observed)))

grid = DataFrame(x = range(-2, 2, length = 101))
X = hcat(ones(nrow(grid)), grid.x)
eta = X * coef(model)
se = sqrt.(vec(sum((X * vcov(model)) .* X, dims = 2)))
z = quantile(Normal(), 0.975)
prob(t) = 1 / (1 + exp(-t))
grid.p = prob.(eta)
grid.low = prob.(eta .- z .* se)
grid.high = prob.(eta .+ z .* se)

fig = Figure(size = (360, 252), fontsize = 11)
ax = Axis(fig[1, 1], xlabel = "Stimulus level", ylabel = "Probability of success",
    xticks = -2:2, yticks = 0:0.25:1)
hidespines!(ax, :t, :r)
ylims!(ax, 0, 1)
ink = "#116B71"
band!(ax, grid.x, grid.low, grid.high; color = (ink, 0.18))
lines!(ax, grid.x, grid.p; color = ink, linewidth = 2, label = "Predicted")
scatter!(ax, observed.x, observed.rate; color = "#A5421F",
    markersize = 9, label = "Observed")
axislegend(ax; position = :lt, framevisible = false)

${exportsFor("probability_band", "grid")}`,
  },
];
