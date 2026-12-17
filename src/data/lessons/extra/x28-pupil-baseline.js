import { eyePractice } from "../../eyePractice.js";

export default eyePractice({
  id: "pupil-baseline",
  title: "瞳孔径のベースライン補正",
  tag: "直径と変化量を比べ、瞬きが基準値に与える影響を調べる",
  reflection: {
    question: "補正後にAとBの順序が逆転したら何を見ますか？",
    answer: "各試行の基準の違い、基準区間の欠測と異常値、補正前の系列、照明と視線位置を確認します。大きい直径と大きい増加量は別の問いです。",
  },
  pages: [
    {
      t: "何を基準に瞳孔の開きを測る？",
      b: [
        "語の開始から500〜1,000 msで、どちらの試行の瞳孔が大きく開いたでしょうか。補講25と同じ架空の1人・2試行です。直径 `pupil_mm` はmm単位で、無効値をすでに欠測にしています。実際の機器では面積や任意単位のこともあります。",
        "CSVとJuliaの実習ファイルを同じフォルダに保存し、そこでJuliaを起動します。初回は `julia>` で `import Pkg; Pkg.activate(\".\"); Pkg.add([\"CSV\", \"DataFrames\"])` を実行します。次回からは `import Pkg; Pkg.activate(\".\")` で開けます。下の例から順に試すか、`include(\"pupil-baseline.jl\")` でまとめて実行します。",
        "まず、−200 ms以上0 ms未満の4点がすべて有効なときだけ基準を計算します。4点という規則はこの例の設定です。",
      ],
      code: `using CSV, DataFrames, Statistics
eye = CSV.read("gaze-pupil.csv", DataFrame)
function baseline(g)
    pre = (-200 .<= g.time_ms) .& (g.time_ms .< 0)
    g.time_ms[pre] == [-200, -150, -100, -50] || return missing
    return mean(g.pupil_mm[pre])
end
events = groupby(eye, [:id, :trial], sort = true)
println(round.([baseline(g) for g in events], digits = 2))`,
      out: "[3.2, 3.5]",
      a: ["Aの基準は3.20 mm、Bは3.50 mmです。ここでの `mean` は欠測が一つでもあれば `missing` を返します。基準の誤差は、その試行で基準を引いたすべての時点に伝わります。"],
      rNote: "作業フォルダにCSVを置きます。基準を取るときはna.rmを指定しません。",
      rCode: `eye <- read.csv("gaze-pupil.csv", na.strings = "")
baseline <- function(g) {
  pre <- g$time_ms >= -200 & g$time_ms < 0
  if (!identical(g$time_ms[pre], seq(-200L,-50L,50L))) return(NA_real_)
  mean(g$pupil_mm[pre])
}
events <- split(eye, list(eye$id, eye$trial), drop = TRUE)
print(sapply(events, baseline))`,
      download: {
        path: "data/gaze-pupil.csv",
        label: "実習の表を保存（gaze-pupil.csv）",
      },
    },
    {
      t: "直径と増加量で順序が変わる",
      b: ["この区間の有効な直径を平均し、各試行の基準を引きます。ここでも終了時刻の1,000 msを含めません。"],
      code: `for g in events
    rows = (500 .<= g.time_ms) .& (g.time_ms .< 1000)
    values = collect(skipmissing(g.pupil_mm[rows]))
    raw = isempty(values) ? missing : mean(values)
    change = raw - baseline(g)
    println(g.trial[1], " ", length(values), " ", round(raw, digits = 2), " ", round(change, digits = 2))
end`,
      out: `A 8 3.4 0.2
B 8 3.6 0.1`,
      a: [
        "有効点はそれぞれ8点で、測れた時刻の組み合わせは少し違います。直径はBのほうが大きく、増加量はAのほうが大きいです。",
        "反応には遅れがあります。語の開始直後の差を、今聞いた語だけに帰さないようにしましょう。光量、視線の角度、直前の刺激、キー押しも瞳孔径に影響します。",
      ],
      rNote: "対象区間には欠測を除いた平均を使います。基準と対象区間の規則を分けています。",
      rCode: `for (g in events) {
  v <- na.omit(g$pupil_mm[g$time_ms >= 500 & g$time_ms < 1000])
  raw <- if (length(v)) mean(v) else NA_real_
  print(c(length(v), raw, raw - baseline(g)))
}`,
      fig: {
        src: "figures/pupil-baseline.svg",
        alt: "試行Aの平均直径3.4 mmは基準から0.2 mm増加し、Bは3.6 mmで0.1 mm増加。",
        cap: "上段は直径、下段は各試行の基準を引いた値です。同じ点から計算してもAとBの順序が変わります。",
      },
    },
    {
      t: "瞬きで基準が極端に小さかったら",
      b: ["試行Bの同じ直径3.60 mmを、正常な基準3.50 mmと、記録の歪みで0.10 mmになった架空の基準で補正します。2行目は倍率です。"],
      code: `base = [3.5, 0.1]
println(round.(3.6 .- base, digits = 2))
println(round.(3.6 ./ base, digits = 2))`,
      out: `[0.1, 3.5]
[1.03, 36.0]`,
      a: [
        "小さな値で割ると36倍に跳ねます。減算でも3.5 mmの増加に見えるため、補正前後の線、基準値の分布、瞬きの周囲を確認します。記録のない区間はこの例では補間していません。",
        "基準にすでに条件の影響があるなら、引くことで本来調べたかった差まで小さくなる場合があります。課題のどの時点で差が生じ得るかを先に考えます。",
      ],
      rNote: "引き算にはmmの単位が残り、割り算は単位のない比になります。",
      rCode: `base <- c(3.5, 0.1)
print(round(3.6 - base, 2))
print(round(3.6 / base, 2))`,
      readings: [
        {
          author: "Mathôt ほか（2018）Behavior Research Methods 50, 94–106",
          title: "Safe and sensible preprocessing and baseline correction of pupil-size data",
          url: "https://doi.org/10.3758/s13428-017-1007-2",
          doi: "10.3758/s13428-017-1007-2",
          guide: "図1で青の2試行の基準が条件平均をどう動かすかを確認します。図3〜5では実測の系列と基準のヒストグラムを照合します。図4の400はその実験の任意単位です。",
        },
      ],
      relatedLesson: "pupil-gamm",
    },
  ],
  ex: [
    {
      k: "choice",
      afterPage: "直径と増加量で順序が変わる",
      q: "試行Aの基準が0.1 mm過小なら、補正後の系列はどうなりますか？",
      opts: ["全時点が0.1 mm下がる", "全時点が0.1 mm上がる", "補正後は変わらない"],
      ans: 1,
      hint: "いつもより小さい値を引きます。",
      why: "3.40 − 3.10 = 0.30 mmです。本来の0.20 mmより0.10 mm大きくなります。",
    },
    {
      k: "choice",
      afterPage: "瞬きで基準が極端に小さかったら",
      q: "直径の変化が大きい試行ほど、認知負荷も大きいと結論できますか？",
      opts: ["全点があればできる", "基準を引けばできる", "光量や視線位置など他の要因も調べる必要がある"],
      ans: 2,
      hint: "視線の向く先が違えば目に入る光も変わります。",
      why: "測定条件の影響を見分けるには実験設計と記録の点検が必要です。",
    },
  ],
});
