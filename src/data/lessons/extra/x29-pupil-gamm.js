import { eyePractice } from "../../eyePractice.js";

export default eyePractice({
  id: "pupil-gamm",
  title: "瞳孔径のGAMMと試行内の自己相関",
  tag: "同じ試行の隣接点を選び、時刻ごとの予測差と区間を読む",
  reflection: {
    question: "1,100 msで帯が0を外れたら、そこが効果の開始ですか？",
    answer: "区間は指定した1時点での条件差についてのものです。全時間帯を探索したときの誤差や、差が始まる時刻の不確かさはこの区間だけでは分かりません。",
  },
  pages: [
    {
      t: "どの測定点が「隣」になるか",
      b: [
        "語の開始からの時間に沿って瞳孔径の変化を比べます。試行を重ねた練習の効果を扱う補講24とは、時間の意味が異なります。",
        "まず2試行の短い例を使います。時刻順で、試行1では100 msが欠測しています。50 msだけ離れた同じ試行の組を探しましょう。`diff` は隣の値から手前の値を引きます。",
        "CSVとJuliaの実習ファイルを同じフォルダに保存し、そこでJuliaを起動します。初回は `julia>` で `import Pkg; Pkg.activate(\".\"); Pkg.add([\"CSV\", \"DataFrames\"])` を実行します。次回からは `import Pkg; Pkg.activate(\".\")` で開けます。下の例から順に試すか、`include(\"pupil-gamm.jl\")` でまとめて実行します。",
      ],
      code: `event = [1, 1, 1, 2, 2, 2]
ms = [0, 50, 150, 0, 50, 100]
adjacent = (diff(event) .== 0) .& (diff(ms) .== 50)
j = findall(adjacent) .+ 1
println(j)
println(collect(zip(j .- 1, j)))`,
      out: `[2, 5, 6]
[(1, 2), (4, 5), (5, 6)]`,
      a: [
        "2行目と3行目では時刻が100 ms離れています。3行目と4行目では試行が変わります。後ろの行番号を得るために1を足しています。",
        "Rの実習では別の架空実験を作ります。16人が8項目を1回ずつ見ます。各人のA・Bは4試行ずつ。基準からの変化量（mm）を0〜2,000 msまで50 ms間隔で直接生成し、欠測はありません。",
      ],
      rNote: "Rではmgcvを使って配布表の元になる架空のデータを作ります。この章のR欄を同じセッションで上から順に実行するか、空のフォルダに pupil-gamm.R を保存し、ターミナルでそのフォルダに移って Rscript --vanilla pupil-gamm.R を実行します。結果は pupil-gamm-refit.csv に保存されます。ここでは参加者と項目の組が試行を一意に決めます。繰り返し提示する設計なら試行番号も使います。",
      rCode: `library(mgcv)
set.seed(290)
d <- expand.grid(ms = seq(0, 2000, 50), item = factor(1:8), id = factor(1:16))
d$cue <- factor(ifelse((as.integer(d$id) + as.integer(d$item)) %% 2 == 0, "A", "B"))
d$event <- interaction(d$id, d$item, drop = TRUE)
d <- d[order(d$event, d$ms), ]
d$first <- !duplicated(d$event)
rho <- 0.6
err <- replicate(nlevels(d$event), as.numeric(arima.sim(list(ar = rho), n = 41, sd = .025)))
u <- rnorm(16, 0, .02)
v <- rnorm(8, 0, .01)
w <- rnorm(nlevels(d$event), 0, .015)
d$delta <- (.12 + .06 * (d$cue == "B")) * exp(-((d$ms - 1150) / 450)^2) +
  u[d$id] + v[d$item] + w[d$event] + as.vector(err)`,
      download: {
        path: "data/pupil-gamm.csv",
        label: "実習の表を保存（pupil-gamm.csv）",
      },
    },
    {
      t: "残差の自己相関を点検する",
      b: ["残差は観測値から予測値を引いたものです。短い数列を用意し、前のページで選んだ3組だけを比べます。`cor` は二つのベクトルの相関を計算します。"],
      code: `using Statistics
r = [-2.0, -1, 3, 1, 2, 0]
println(round(cor(r[j .- 1], r[j]), digits = 3))`,
      out: "0.577",
      a: [
        "0.577は短い例の相関です。この3組だけでは依存の強さを安定して推定できません。実際には試行ごとの予測と観測も重ね、曲線の形の取り残しを調べます。",
        "R実習では条件別の時間曲線と、参加者・項目・試行のランダム切片を使います。1時点前の誤差を引き継ぐAR(1)で、生成に使った既知の係数0.6を与えます。隣接相関は初期モデルの残差で約0.557、調整後の標準化残差で約−0.003です。別のデータには改めて診断が必要です。",
      ],
      rNote: "bamは行の順を使います。試行の先頭をAR.startで指定し、補正後はstd.rsdを調べます。この例は等間隔です。観測間隔が異なる実測で、欠測行を消してそのままつなげないでください。",
      rCode: `form <- delta ~ cue + s(ms, by = cue, k = 9) +
  s(id, bs = "re") + s(item, bs = "re") + s(event, bs = "re")
initial <- bam(form, data = d, discrete = TRUE)
fit <- bam(form, data = d, discrete = TRUE, rho = rho, AR.start = first)
j <- which(!d$first)
lag1 <- function(x) cor(x[j - 1], x[j])
print(round(c(lag1(residuals(initial)), lag1(fit$std.rsd)), 3))`,
      readings: [
        {
          author: "van Rij ほか（2019）Trends in Hearing 23, 1–22",
          title: "Analyzing the Time Course of Pupillometric Data",
          url: "https://doi.org/10.1177/2331216519832483",
          doi: "10.1177/2331216519832483",
          guide: "図10では振幅の異なる試行を共通曲線で表すだけで残差が相関します。図11は試行ごとの曲線を使う例です。図8と14の差の帯の幅を比べましょう。この実習は仕組みを分けるため、試行差を切片に絞った別の例です。",
        },
      ],
    },
    {
      t: "1,100 msでの変化量の差を読む",
      b: [
        "配布表はランダム切片を0に固定したAとBの予測と、差の標準誤差 `se` を含みます。Rでは両条件の予測に共通する係数の共分散を使って計算しました。",
        "Juliaでは列ごとにB−Aを計算し、1,100 msでの近似95%区間を求めます。`1.96` は正規近似の係数です。",
      ],
      code: `using CSV, DataFrames
g = CSV.read("pupil-gamm.csv", DataFrame)
gap = g.b .- g.a
i = only(findall(==(1100), g.ms))
margin = 1.96 * g.se[i]
println(round.([gap[i], gap[i] - margin, gap[i] + margin], digits = 3))`,
      out: "[0.066, 0.056, 0.075]",
      a: [
        "この架空例では語の開始後1,100 msの平均変化量はBがAより0.066 mm大きく、時点別の近似95%区間は0.056〜0.075 mmです。区間はモデルと平滑化の設定に条件づけています。",
        "全時点を同時に覆う帯ではありません。区間が初めて0を外れた点を、そのまま差が始まった時刻とは呼べません。実習では指定時刻の比較にとどめます。",
      ],
      rNote: "予測の設計行列からランダム切片の列を0にして、同じ時刻の行を引きます。差の行Dと共分散行列から標準誤差を作ります。再実行すると同名の再推定用CSVを更新します。",
      rCode: `grid <- expand.grid(ms = seq(0, 2000, 50), cue = levels(d$cue),
                    id = levels(d$id)[1], item = levels(d$item)[1],
                    event = levels(d$event)[1])
X <- predict(fit, grid, type = "lpmatrix")
X[, grepl("^s[(](id|item|event)[)]", colnames(X))] <- 0
A <- X[grid$cue == "A", ]
B <- X[grid$cue == "B", ]
D <- B - A
se <- sqrt(rowSums((D %*% vcov(fit)) * D))
g <- data.frame(ms = unique(grid$ms), a = drop(A %*% coef(fit)),
                b = drop(B %*% coef(fit)), se, row.names = NULL)
print(round(g[g$ms %in% c(0, 1100, 2000), ], 4))
write.csv(g, "pupil-gamm-refit.csv", row.names = FALSE)`,
      fig: {
        timeline: "pupil-gamm",
        src: "figures/pupil-gamm.svg",
        alt: "BからAを引いた瞳孔径の変化量の差。1,100 msの推定値は0.066 mm。",
        cap: "線は予測差、帯は各時点の近似95%区間です。縦の破線は1,100 msです。紫の線を動かして、指定した時刻の差を読みます。",
      },
      download: {
        path: "data/model-reading.bib",
        label: "参考文献を保存（BibTeX）",
      },
    },
  ],
  ex: [
    {
      k: "choice",
      afterPage: "どの測定点が「隣」になるか",
      q: "同じ人が同じ項目を2回見ます。独立した試行の境目はどう扱いますか？",
      opts: ["毎時点で切る", "参加者・項目だけでつなぐ", "試行番号も使って別系列にする"],
      ans: 2,
      hint: "次の試行の0 msを前の試行の末尾とつなげるか考えます。",
      why: "各試行内で時間順に整列し、試行をまたぐ対は作りません。",
    },
    {
      k: "choice",
      afterPage: "1,100 msでの変化量の差を読む",
      q: "この例の0.066 mmはどんな量ですか？",
      opts: ["1,100 msでの平均変化量のB−A", "個人ごとの最大直径の平均", "AとBで初めて差が出た時刻"],
      ans: 0,
      hint: "比較した時刻、単位、引く順序を読み直します。",
      why: "両条件を同じ時刻で比べました。ピークや開始時刻を推定する計算はしていません。",
    },
  ],
});
