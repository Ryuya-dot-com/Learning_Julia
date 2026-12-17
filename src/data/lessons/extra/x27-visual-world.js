import { eyePractice } from "../../eyePractice.js";

export default eyePractice({
  id: "visual-world",
  title: "視覚世界パラダイムと二項GAMM",
  tag: "一度でも見たかと、各時点で見る確率を区別する",
  reflection: {
    question: "条件Bのほうが早く対象を見始めた、と800 msの確率差から言えますか？",
    answer: "800 msで対象に視線が向く予測確率の差です。最初に視線が入った時刻や群間の開始時刻の差を推定したわけではありません。",
  },
  pages: [
    {
      t: "一度でも見たか、何点で見たか",
      b: [
        "視覚世界パラダイムでは、発話を聞きながら絵などを見るときの視線を記録します。まず、欠測のない2試行を考えます。各行が1試行、各列が同じ間隔の1時点で、対象に視線があれば1です。",
        "CSVとJuliaの実習ファイルを同じフォルダに保存し、そこでJuliaを起動します。初回は `julia>` で `import Pkg; Pkg.activate(\".\"); Pkg.add([\"CSV\", \"DataFrames\"])` を実行します。次回からは `import Pkg; Pkg.activate(\".\")` で開けます。下の例から順に試すか、`include(\"visual-world.jl\")` でまとめて実行します。",
      ],
      code: `using Statistics
looks = [1 1 1 0 0; 0 0 0 0 1]
println(100 * mean(any(looks .== 1, dims = 2)))
println(100 * mean(looks))`,
      out: `100.0
40.0`,
      a: [
        "`any(..., dims = 2)` は各行に一つでも1があるかを返します。2試行とも一度は見たので100%。10点のうち4点なので、測定点に占める割合は40%です。",
        "次は各時点で対象に視線が向く確率を比べます。配布表は、手がかりA・Bを比べる別の架空実験です。16人が8項目ずつ見て、各試行は0〜2,000 msの100 ms間隔、欠測はありません。",
      ],
      rNote: "Rではmgcvを使って配布表の元になる架空のデータを作ります。この章のR欄を同じセッションで上から順に実行するか、空のフォルダに visual-world.R を保存し、ターミナルでそのフォルダに移って Rscript --vanilla visual-world.R を実行します。結果は visual-world-refit.csv に保存されます。条件は参加者と項目で入れ替えます。各時点を条件付きで独立に発生させる簡略例です。",
      rCode: `library(mgcv)
set.seed(270)
d <- expand.grid(ms = seq(0, 2000, 100), item = factor(1:8), id = factor(1:16))
d$cue <- factor(ifelse((as.integer(d$id) + as.integer(d$item)) %% 2 == 0, "A", "B"))
u <- rnorm(16, 0, .45)
v <- rnorm(8, 0, .25)
eta <- -1.4 + 2 * plogis((d$ms - 650) / 190) +
  (d$cue == "B") * exp(-((d$ms - 750) / 400)^2) + u[d$id] + v[d$item]
d$look <- rbinom(nrow(d), 1, plogis(eta))`,
      readings: [
        {
          author: "Ito & Knoeferle（2023）Behavior Research Methods 55, 3461–3493",
          title: "Analysing data from the psycholinguistic visual-world paradigm: Comparison of different analysis methods",
          url: "https://doi.org/10.3758/s13428-022-01969-3",
          doi: "10.3758/s13428-022-01969-3",
          guide: "p. 3465の1秒間の例で、二つの対象を見た時間と有無を比べます。図3で差の有無と開始時刻の比較を区別し、図9で何を引いたかを確認してください。図9の対数比は、この例の確率差と尺度が異なります。",
        },
      ],
      download: {
        path: "data/visual-world.csv",
        label: "実習の表を保存（visual-world.csv）",
      },
    },
    {
      t: "二項GAMMの予測を確率に戻す",
      b: [
        "0/1を応答にする一般化加法混合モデル（GAMM）で、条件ごとの時間曲線と、参加者・項目ごとの水準のずれを推定しました。Rの `mgcv` で求めた表ではそのずれを0に固定し、各時点のロジットを `eta_a` と `eta_b` に保存しています。",
        "Juliaで逆ロジット関数を書き、800 msの予測をパーセントで表示しましょう。`only` は一致する行番号が一つだけであることを確かめます。",
      ],
      code: `using CSV, DataFrames
g = CSV.read("visual-world.csv", DataFrame)
prob(x) = 1 / (1 + exp(-x))
a = prob.(g.eta_a)
b = prob.(g.eta_b)
i = only(findall(==(800), g.ms))
println(round.(100 .* [a[i], b[i]], digits = 1))`,
      out: "[45.2, 69.0]",
      a: ["800 msでAは45.2%、Bは69.0%。これは参加者と項目のずれを0に置いた予測です。全参加者・項目の組で確率を求めて平均する場合は、一般に別の値になります。"],
      rNote: "条件別の平滑項をbyで作り、ランダム切片を予測から除きます。",
      rCode: `fit <- gam(look ~ cue + s(ms, by = cue, k = 7) +
           s(id, bs = "re") + s(item, bs = "re"),
           data = d, family = binomial(), method = "REML")
grid <- expand.grid(ms = seq(0, 2000, 100), cue = levels(d$cue),
                    id = levels(d$id)[1], item = levels(d$item)[1])
z <- predict(fit, grid, type = "link", exclude = c("s(id)", "s(item)"))
g <- data.frame(ms = unique(grid$ms), eta_a = z[grid$cue == "A"],
                eta_b = z[grid$cue == "B"], row.names = NULL)`,
      fig: {
        timeline: "visual-world",
        src: "figures/visual-world.svg",
        alt: "AとBの視線の予測確率。800 msではBが高く、後半では近づく。",
        cap: "0 msは標的語の開始です。紫の線を動かして、800 msと1,800 msでAとBの予測確率を比べましょう。",
      },
    },
    {
      t: "確率に戻してから引く",
      b: ["各条件の確率を先に計算し、BからAを引きます。`100 .*` で差をパーセントポイントにします。100 ms間隔で0から並ぶので、0、800、1,800 msは1、9、19行目です。"],
      code: `gap = 100 .* (b .- a)
@assert gap ≈ g.gap_pp
println(round.(gap[[1, i, 19]], digits = 1))`,
      out: "[-1.7, 23.8, -2.0]",
      a: [
        "800 msではBが23.8ポイント高いという点推定です。ロジット同士の差を逆ロジットに入れると、同じ条件を引いたときさえ0.5になってしまいます。",
        "実際の視線は同じ対象にとどまりやすく、近接点が相関します。ここでは確率の読み方に絞っています。時点ごとの符号や有意性を探して、差が始まる時刻や続く長さを決めることはできません。",
      ],
      rNote: "plogisで確率に戻します。再実行すると同名の再推定用CSVを更新します。",
      rCode: `g$gap_pp <- 100 * (plogis(g$eta_b) - plogis(g$eta_a))
print(round(g[g$ms %in% c(0, 800, 1800), ], 3))
write.csv(g, "visual-world-refit.csv", row.names = FALSE)`,
      relatedLesson: "pupil-baseline",
    },
  ],
  ex: [
    {
      k: "choice",
      afterPage: "一度でも見たか、何点で見たか",
      q: "両試行とも1点だけ対象を見た場合、一度でも見た試行の割合は？",
      opts: ["20%", "40%", "100%"],
      ans: 2,
      hint: "分母は2試行です。",
      why: "2試行とも該当します。測定点を分母にすると2/10です。",
    },
    {
      k: "choice",
      afterPage: "確率に戻してから引く",
      q: "同じ時刻の予測ロジットがAとBで等しい場合、確率差はいくつですか？",
      opts: ["0ポイント", "50ポイント", "100ポイント"],
      ans: 0,
      hint: "二つの予測を別々に確率に戻します。",
      why: "同じ入力なら同じ確率が返るので、引いた値は0です。",
    },
  ],
});
