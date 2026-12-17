// https://strengejacke.github.io/sjPlot/reference/plot_model.html
// https://beacon-biosignals.github.io/Effects.jl/stable/api/
// https://juliastats.org/MixedModels.jl/stable/prediction/
export default {
  id: "glmm-predictions",
  title: "sjPlotから学ぶGLMMの予測プロットと周辺効果",
  tag: "同じ二項モデルで参加者・項目を選び、成功確率と条件差を比べる",
  reflection: {
    question: "予測図の説明が「条件Bで成功率が28ポイント上がる」だけでした。読み手に何を補いますか？",
    answer: "比較の向き、対象、固定した値、平均の取り方、区間の意味を補います。この例の28.0ポイントは、参加者と項目のランダム切片をともに0としたときのBとAの予測確率の差です。新しい人と項目の分布で平均した差は約24.1ポイントです。",
  },
  pages: [
    {
      t: "誰の成功確率を描く？",
      b: [
        "条件AとBのどちらで正答しやすいでしょう？　80人が16項目に1回ずつ答えた合成データに、成功と失敗を扱う二項一般化線形混合モデル（GLMM）を当てはめました。参加者ごとの得意・不得意と項目ごとの難しさを、2種類のランダム切片で表します。",
        "下の図の3行は同じモデルによる予測です。成功確率を `p` とするとオッズは `p / (1 - p)` です。例えば成功確率が75%なら、成功と失敗の比は3対1です。参加者をS1からS2へ替えてみましょう。どの行の差が動きますか？　ブラウザだけで試せます。",
      ],
      glmmPredictions: true,
      a: [
        "**1行目**は選んだ人と項目の推定ランダム切片を使った条件付き予測です。各組で観測したのはAかBの片方だけです。両方の点が実測値というわけではありません。",
        "**2行目**は両方のランダム効果を0に固定した予測です。**3行目**は新しい人と項目を想定し、モデルが推定した2つの分布に従って確率を平均した予測です。どちらも選択した人と項目には依存しません。",
        "RのsjPlotで表を作る `tab_model` や、予測図を描く `plot_model(model, type = 'pred')` を使っていた人は、まず図の対象を決めましょう。conditional effect（条件付き効果）という言葉だけでは、何に条件づけたかが伝わりません。",
      ],
      rNote: "`sjPlot::tab_model` に相当する表ならJuliaの `coeftable` や `RegressionTables.jl`、予測表は `Effects.jl`、描画は `CairoMakie` が使えます。Rで使ったモデル式、参照値、予測の尺度、ランダム効果の扱いをそろえて比べます。",
    },
    {
      t: "手元で同じモデルを作る",
      b: [
        "図だけで学ぶ場合は、この先も表示例を読み進められます。実行する場合は下のファイルを新しいフォルダに保存し、そのフォルダでJuliaを起動します。`julia>` で `pwd()` を入力すると、いま開いているフォルダが分かります。",
        "初回は `julia>` で `import Pkg; Pkg.activate(\".\"); Pkg.add([\"MixedModels\", \"GLM\", \"DataFrames\", \"Distributions\", \"Effects\", \"CairoMakie\"])` を実行します。次回からは同じフォルダで `import Pkg; Pkg.activate(\".\")` とします。初回の準備には時間がかかります。",
      ],
      download: { path: "data/glmm-probabilities.jl", label: "Juliaの実習ファイルを保存" },
      code: `include("glmm-probabilities.jl")
println(size(binary_df))
println(round.(coef(m_binary), digits = 3))
println(round.(pred.p[1:2], digits = 3))`,
      out: `(1280, 4)
[-0.478, 1.154]
[0.415, 0.693]`,
      a: [
        "`include` がデータの生成と `MixedModels.jl` による推定を行います。1行は1回答、全1,280行です。式は `response ~ 1 + condition + (1 | subj) + (1 | item)` です。成功を1、失敗を0、条件Aを0、Bを1としています。",
        "2行目は切片と傾きです。3行目はS1とI1での予測確率です。実習ファイルでは `predict` に既知の参加者と項目を渡して照合します。`predict` の `new_re_levels = :population` は、未知の水準の効果を0にする指定です。例えばS1が新しい項目に答えるときは、S1の推定値を残して項目の切片だけを0にします。後でこの結果 `s1_zero` を使います。",
        "この例をMixedModels.jl 5.8.0で実行すると、観測済みの条件を再予測した値と、推定時の `fitted` の値には最大約0.23ポイントの差があります。図は予測用の表に対して計算した値を使います。`max_fitted_gap` で最大差を確認できます。",
      ],
    },
    {
      t: "ロジットから確率へ戻す",
      b: [
        "図の2行目を作ります。参照グリッドは予測したい条件の一覧です。`Effects.jl` の `effects` にAとBを指定します。既定の出力はこのモデルではロジット、つまり成功オッズの自然対数です。",
        "`invlink = AutoInvLink()` を指定すると確率に戻せます。区間は `level = 0.95` と明示してロジット上で作り、下限と上限を別々に `logistic_glmm` で確率に戻します。この関数の定義は実習ファイルにあります。",
      ],
      rNote: "Rの `plogis` はロジットを確率に戻します。表示例のロジットは小数第3位までに丸めてあるので、厳密な比較には丸める前の値を使います。",
      rCode: `p_zero <- plogis(c(-0.478, 0.677))
print(round(p_zero, 3))`,
      code: `design = Dict(:condition => [0, 1])
link = effects(design, m_binary; level = 0.95)
p = effects(design, m_binary; invlink = AutoInvLink()).response
lo = logistic_glmm.(link.lower)
hi = logistic_glmm.(link.upper)
for values in (link.response, p, lo, hi)
    println(round.(values, digits = 3))
end`,
      out: `[-0.478, 0.677]
[0.383, 0.663]
[0.315, 0.593]
[0.455, 0.726]`,
      a: [
        "順にロジット、成功確率、95%信頼区間の下限、上限です。Aの予測は38.3%で、区間は約31.5%から45.5%です。マイナスのロジットは成功確率が50%未満という意味です。",
        "予測は固定効果に基づきます。ランダム効果を0にしてから確率へ戻す操作と、いろいろなランダム効果で確率へ戻してから平均する操作は、一般に異なる値を返します。",
      ],
    },
    {
      t: "条件ごとの確率と区間を描く",
      b: [
        "`CairoMakie` の `rangebars!` で区間を、`scatter!` で点を描きます。横軸の0と1には条件名を表示します。`save` は作業フォルダにSVG形式の予測プロットを保存します。",
      ],
      code: `using CairoMakie
fig = Figure(size = (440, 285), fontsize = 16)
ax = Axis(fig[1, 1], xticks = ([0, 1], ["A", "B"]),
          ylabel = "Success probability",
          title = "Random intercepts set to zero")
limits!(ax, -0.5, 1.5, 0, 1)
rangebars!(ax, link.condition, lo, hi;
           color = "#6D3E86", whiskerwidth = 14)
scatter!(ax, link.condition, p; color = "#6D3E86", markersize = 13)
save("glmm-intervals.svg", fig)`,
      fig: {
        src: "figures/glmm-intervals.svg",
        alt: "ランダム切片を0に固定した成功確率。Aは38.3%で95%信頼区間31.5〜45.5%、Bは66.3%で59.3〜72.6%。",
        cap: "点は両ランダム切片を0とした成功確率、縦棒は各条件の点ごとの95%信頼区間です。ロジット上のWald区間の両端を確率に戻しました。",
      },
      a: [
        "ここでの信頼区間は、両方のランダム切片を0とした成功確率の推定に伴う不確かさを示します。次の1回答は0か1です。将来の観測のばらつきも含む予測区間とは読み方が違います。",
        "2本の縦棒の重なりでは差の区間は分かりません。差の信頼区間が必要なら、例えばモデルからデータを繰り返し生成して再推定し、毎回同じ2条件の予測を引きます。周辺化する場合は、毎回の分散推定値で平均も計算し直します。",
      ],
    },
    {
      t: "新しい人と項目での平均を求める",
      readings: [{
        author: "Pavlou, Ambler, Seaman & Omar（2015）BMC Medical Research Methodology, 15, 59",
        title: "A note on obtaining correct marginal predictions from a random intercepts model for binary outcomes",
        url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC4525751/",
        doi: "10.1186/s12874-015-0046-6",
        guide: "式（5）と式（6）で、新しい施設のランダム切片を0に置く場合と、施設間のばらつきに応じて確率を平均する場合を比較します。論文では施設の切片が1つです。教材では独立な参加者と項目の2つに応用しています。",
      }],
      b: [
        "図の3行目を再現します。このモデルでは参加者と項目のランダム切片に、互いに独立な平均0の正規分布を仮定しています。2つを足した分布の標準偏差が `binary_random_sd` です。",
        "実習ファイルの `normal_grid` は標準正規分布を等確率の2万区間に分け、各区間を代表する分位点を並べたものです。各点で確率に戻し、平均を取って積分を近似します。",
        "後半では、すでに回答したS1が新しい項目に答える場合を考えます。S1の推定値はそのまま使い、項目の切片だけを0とした場合と、項目の標準偏差 `binary_item_sd` を使って平均した場合を比べます。",
      ],
      code: `avg = [mean(logistic_glmm.(η .+ binary_random_sd .* normal_grid))
       for η in link.response]
println(round.(avg, digits = 3))
for pair in (p, avg)
    println(round(100 * (pair[2] - pair[1]), digits = 1))
end

s1 = link.response .+ by_person["S1"]
s1_avg = [mean(logistic_glmm.(η .+ binary_item_sd .* normal_grid))
          for η in s1]
println(round.(s1_zero, digits = 3))
println(round.(s1_avg, digits = 3))`,
      out: `[0.399, 0.641]
28.0
24.1
[0.366, 0.647]
[0.37, 0.644]`,
      a: [
        "ランダム効果を0に固定した確率差は28.0ポイント、両方の分布で平均した差は24.1ポイントです。差は丸める前の確率から計算します。条件付きオッズ比は3.171、平均した確率から計算した周辺オッズ比は2.682です。",
        "最後の2行はどちらもS1の予測です。Aで比べると、項目の切片を0に置いた場合は36.6%、新しい項目の分布で平均した場合は37.0%です。`:population` という名前だけで平均の取り方を判断しないようにしましょう。",
        "ここではS1の推定値を固定し、その推定の不確かさは含めていません。ランダム傾きもある場合、ランダムな部分の分散は条件や切片との共分散にも依存します。",
      ],
    },
    {
      t: "どの集団で平均するか図に書く",
      relatedLesson: "interaction-report",
      b: [
        "周辺効果として条件をAからBへ変えたときの確率差を報告する場面を考えます。条件が2つなら、AとBを同じ対象について予測し、BからAを引きます。例えば年齢との交互作用があれば、年齢ごとの条件差を図にすると、どの年齢で差が広がるかを読めます。連続変数なら、1単位の変化を比べるのか、ある点での微分を求めるのかも区別します。",
        "別の例で、経験の少ない人と多い人の予測確率差がそれぞれ10ポイント、30ポイントとします。経験を固定するか、2群に等しい重みを与えるか、対象集団の構成比を使うかで、答えはどう変わりますか？",
      ],
      code: `gap = [10.0, 30.0]
println(gap[1])
println(mean(gap))
println(sum([0.8, 0.2] .* gap))`,
      out: `10.0
20.0
14.0`,
      a: [
        "経験の少ない群に固定すると10、両群を等しく扱うと20、構成比が8対2なら14ポイントです。経験などの共変量については「どんな人を何割ずつ含めたか」、ランダム効果については「誰の推定値を使い、どの分布で平均したか」を別々に記録します。反復測定で各行を等しく重みづけると試行の多い人が重くなります。",
        "連続共変量を平均に固定した人の予測と、実際の各人の予測の平均も一般には異なります。年齢を横軸にするなら、両条件で実際に観測した年齢の範囲を確かめましょう。片方の条件に高齢者がいないとき、高齢での比較には外挿が含まれます。",
        "図には対象、固定した共変量、平均の重み、ランダム効果の扱い、尺度、区間の意味を書きます。例えば「新しい参加者と項目のランダム切片の分布で平均した予測成功確率。条件Aで39.9%、Bで64.1%。点推定のみ」と書けます。",
      ],
    },
  ],
  ex: [
    {
      k: "choice", afterPage: "誰の成功確率を描く？",
      q: "図で参加者だけを替えました。値が変わり得るのはどの行ですか？",
      opts: ["選んだ参加者と項目の行", "ランダム効果を0に固定した行", "新しい人と項目で平均した行"], ans: 0,
      hint: "選んだ人の推定ランダム切片を使う行を探します。",
      why: "最初の行だけがその人の推定値を使います。オッズ比が同じでも、基準の確率によって確率差は変わります。",
    },
    {
      k: "choice", afterPage: "ロジットから確率へ戻す",
      q: "ランダム切片を0に固定した条件Aの予測確率は？",
      opts: ["−0.478", "0.399", "0.383"], ans: 2,
      hint: "ロジットを逆リンクで戻した行を読みましょう。",
      why: "−0.478はロジットです。逆リンクで0.383になります。0.399は分布で平均した値です。",
    },
    {
      k: "choice", afterPage: "条件ごとの確率と区間を描く",
      q: "条件Aの31.5〜45.5%という縦棒が表すのは？",
      opts: ["将来の1回答の95%予測区間", "両ランダム切片を0とした成功確率の95%信頼区間", "BとAの確率差の95%信頼区間"], ans: 1,
      hint: "縦棒は各条件に1本ずつあります。",
      why: "条件Aで推定した確率の不確かさです。次の1回答は0か1であり、条件差の区間は別に求めます。",
    },
    {
      k: "choice", afterPage: "どの集団で平均するか図に書く",
      q: "2群の確率差が10と30ポイントです。対象集団の構成比が8対2なら、平均した差は？",
      opts: ["14ポイント", "20ポイント", "24.1ポイント"], ans: 0,
      hint: "1群目に0.8、2群目に0.2を掛けます。",
      why: "8と6を足して14です。20は等しい重み、24.1は別の例でランダム効果の分布を使った結果です。",
    },
    {
      k: "fill",
      afterPage: "どの集団で平均するか図に書く",
      q: "ある条件で2人の予測ロジットが0と2でした。図には2人の予測確率を同じ重みで平均して載せます。確率に戻す操作と平均の順番を直してください。",
      code: `using Statistics
prob(x) = 1 / (1 + exp(-x))
logits = [0.0, 2.0]
avg_p = 〔?〕
println(round(avg_p, digits = 3))`,
      initial: "prob(mean(logits))", show: "mean(prob.(logits))", accept: ["mean(prob.(logits))", "mean(map(prob, logits))", "mean(map(prob,logits))"],
      before: "0.731", after: "0.69",
      placeholder: "prob と mean を使う式",
      hint: "まず `prob.` で各人の値を確率に戻し、その結果を `mean` に渡します。",
      why: "2人の確率は約0.500と0.881です。等しい重みで平均すると約0.69です。ロジットの平均を確率に戻すと約0.731になります。ここで平均した対象はこの2人です。新しい参加者の分布を使う予測とは区別します。",
    },
  ],
};
