const pages = [
  {
    t: "同じ3倍なのに、増える人数が違う？",
    b: [
      "説明文をAからBに替えたとき、正答率の差は経験によって変わるでしょうか。架空の400人分の回答から考えます。経験が少ない人と多い人が200人ずついて、各群で100人がA、別の100人がBを読みました。全員が1回だけ答え、欠測はありません。",
      "図のAとBを結ぶ線の長さを見比べます。次に表示をオッズ比に切り替えてください。オッズは「正答する確率 ÷ 誤答する確率」です。どちらの群でBとAの開きが大きいでしょうか。",
    ],
    interaction: "figure",
    a: [
      "経験少では100人あたり10人と25人が正答し、差は15人分です。経験多では50人と75人で、差は25人分。正答率どうしを引いた値は**パーセントポイント**（以下、ポイント）で表します。",
      "経験少のオッズはAが10/90、Bが25/75で、BをAで割ると3。経験多でも (75/25) ÷ (50/50) = 3 です。「3倍」と「15ポイント」は別々の問いへの答えです。何を比べたいかで、交互作用を調べる尺度が決まります。",
      "以下は表示例だけでも読めます。手元で進めるなら、空のフォルダでJuliaを起動し、`julia>` で `import Pkg; Pkg.activate(\".\"); Pkg.add([\"DataFrames\", \"GLM\", \"CSV\"])` を初回に実行します。ファイルを保存して `include(\"interaction-report.jl\")` で一括実行するか、次のページから同じセッションで順に試します。結果のCSVは同名ファイルを上書きします。",
    ],
    readings: [{
      author: "Vincent Arel-Bundock『Model to Meaning』第10章",
      title: "Interactions and polynomials",
      url: "https://marginaleffects.com/chapters/interactions.html",
      guide: "10.1.1節で、条件と群がどちらもカテゴリの場合を扱います。教科書の表から、同じ群の中で比べる2行を探してみましょう。",
    }],
  },
  {
    t: "4組の正答者数から確率を予測する",
    b: [
      "4つの組ごとに正答者数 `hits` と人数 `total` を入力します。`condition` はAを0、Bを1、`experienced` は経験少を0、経験多を1とする列です。`./` は各行で割り算をします。",
      "二項ロジスティック回帰で正答の確率を求めます。式の `*` は条件、経験、その積の3つをモデルに入れます。割合を渡すため、`wts` で分母の人数も伝えます。`predict` の結果は元の表と同じ行順です。",
    ],
    code: `using DataFrames, GLM

# 4行は順に「少・A」「少・B」「多・A」「多・B」
d = DataFrame(condition = [0, 1, 0, 1], experienced = [0, 0, 1, 1],
              hits = [10, 25, 50, 75], total = fill(100, 4))
d.rate = d.hits ./ d.total
fit = glm(@formula(rate ~ condition * experienced), d,
          Binomial(), LogitLink(); wts = Float64.(d.total))
p = predict(fit, d)
println(round.(p, digits = 3))
println(round.(exp.(coef(fit)), digits = 3))`,
    out: `[0.1, 0.25, 0.5, 0.75]
[0.111, 3.0, 9.0, 1.0]`,
    a: [
      "1行目が予測確率です。4組に対して切片を含む4個の係数を使い、各組の確率を自由に表せるため、ここでは観測割合と一致します。",
      "2行目は係数を `exp` で戻した値です。順に「経験少のAのオッズ」「経験少でのB対Aのオッズ比」「Aでの経験多対少のオッズ比」「2群の条件オッズ比の比」です。最後の値は3 ÷ 3 = 1。したがって、このデータでの積の係数は対数オッズ上で0です。",
    ],
    rNote: "Rのglmでは成功数と失敗数を2列で渡せます。`type = 'response'` で確率を取り出します。次のR欄でもこの `fit` と `d` を使います。",
    rCode: `d <- data.frame(condition = c(0, 1, 0, 1), experienced = c(0, 0, 1, 1),
                hits = c(10, 25, 50, 75), total = 100)
fit <- glm(cbind(hits, total - hits) ~ condition * experienced,
           family = binomial(), data = d)
p <- predict(fit, newdata = d, type = "response")
print(round(p, 3))
print(round(exp(coef(fit)), 3))`,
    readings: [{
      author: "McCabe ほか（2022）Multivariate Behavioral Research, 57, 243–263",
      title: "Interpreting Interaction Effects in Generalized Linear Models of Nonlinear Probabilities and Counts",
      url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8325704/",
      doi: "10.1080/00273171.2020.1868966",
      guide: "式（19）の2つの角括弧を見てください。条件と経験のように両方が2値なら、片方を固定してもう片方を変えたときの差を2つ作り、さらに引きます。次のページで、この4つの予測確率から計算します。",
    }],
  },
  {
    t: "群ごとの確率差を、もう一度引く",
    b: [
      "経験群ごとにBからAを引いたものが、ここでの条件の単純効果です。`p[[2, 4]]` でBの2行、`p[[1, 3]]` でAの2行を取り出します。小数の差に100を掛けるとポイントになります。",
      "確率尺度での交互作用を調べるため、経験多の条件差から経験少の条件差を引きます。これを**差の差**と呼びます。ここでは2群での条件差を比較する量で、時間の前後を使った因果推論は行いません。",
    ],
    code: `odds(x) = x / (1 - x)
for (a, b) in [(p[1], p[2]), (p[3], p[4])]
    println(round(odds(b) / odds(a), digits = 2))
end
gap = 100 .* (p[[2, 4]] .- p[[1, 3]])
println(round.(gap, digits = 1))
println(round(gap[2] - gap[1], digits = 1))`,
    out: `3.0
3.0
[15.0, 25.0]
10.0`,
    a: [
      "オッズ比はいずれも3です。一方、確率差の違いは25 − 15 = 10ポイントです。ロジットから確率に戻す曲線はS字形で、同じだけロジットが動いても出発点によって確率の変わり方が違います。",
      "「周辺効果」と報告するときは、ここでの「AからBへの変更」のように、何をどれだけ動かしたかを添えます。例えば年齢なら、20歳から21歳までの予測の差と、20歳の時点での傾き（微分）は、曲線上では一般に一致しません。",
    ],
    rNote: "Rのmarginaleffectsで群ごとの条件差を確認できます。初回はRで `install.packages('marginaleffects')` を実行します。`comparisons` の比較方向を0から1、出力尺度を確率に指定します。推定値は0.15と0.25なので、表示時に100倍します。",
    rCode: `grid <- data.frame(condition = 0, experienced = c(0, 1))
cmp <- marginaleffects::comparisons(fit,
  variables = list(condition = c(0, 1)), newdata = grid,
  type = "response")
print(round(100 * cmp$estimate, 1))`,
    readings: [{
      author: "Arel-Bundock, Greifer & Heiss（2024）Journal of Statistical Software, 111(9), 1–32",
      title: "How to Interpret Statistical Models Using marginaleffects for R and Python",
      url: "https://www.jstatsoft.org/article/view/v111i09",
      doi: "10.18637/jss.v111.i09",
      guide: "15ページでは観測された国を政治体制別に分けて予測確率を平均します。20ページでは同じ国すべてに両方の体制を当てはめ、国ごとに予測を引いてから平均します。どの国が両方の計算に登場するか、Rのコードで確かめましょう。",
    }],
  },
  {
    t: "差の差に95%信頼区間を付ける",
    fig: {
      src: "figures/interaction-differences.svg",
      alt: "経験少では15ポイント、経験多では25ポイント。差の差10ポイントの95%信頼区間だけが、−6.6から26.6まで0をまたぐ。",
      cap: "丸は各群での正答確率の差（B−A）、ひし形はその差の差（経験多−経験少）です。横線は各比較の95%信頼区間、破線は差が0の位置です。",
    },
    b: [
      "経験多での差が10ポイント大きく見えました。この推定にはどれくらいの不確かさがあるでしょうか。各条件の区間の重なりから判断すると、知りたい差の不確かさを見落とします。",
      "`w` は4つの確率に掛ける重みです。例えば `few` は先頭を引き、2番目を足します。`many - few` は4つの重みをまとめて引き算したものです。出力は推定値、下限、上限の順です。",
      "この例では4組の参加者が独立です。各割合の推定分散を `p × (1 − p) ÷ 人数` とし、重みの2乗を掛けて足します。平方根を取ると標準誤差になります。推定値の上下に標準誤差の1.96倍を取る正規近似（Wald法）を使います。",
    ],
    code: `# この例では4組の人は重ならず、各組の確率を別々に推定できる
var_p = p .* (1 .- p) ./ d.total
function interval(w)
    estimate = 100 * sum(w .* p)
    se = 100 * sqrt(sum(w.^2 .* var_p))
    return [estimate, estimate - 1.96 * se, estimate + 1.96 * se]
end
few = [-1, 1, 0, 0]
many = [0, 0, -1, 1]
for w in (few, many, many - few)
    println(round.(interval(w), digits = 1))
end`,
    out: `[15.0, 4.7, 25.3]
[25.0, 12.0, 38.0]
[10.0, -6.6, 26.6]`,
    a: [
      "両群とも条件差の区間は0を含みません。それでも、差の差の95%信頼区間は−6.6〜26.6ポイントで、0を含みます。経験多のほうが差が大きいと言い切るには不確かさが残ります。両群で同じ大きさだと確認できたわけでもありません。",
      "この例では4組の割合を独立に推定できます。2つの条件差が同じ人の回答や共通の係数に依存するときは、推定値が一緒に動く度合い（共分散）も必要です。差の差の分散は、2つの条件差の分散の和から、両者の共分散の2倍を引いた値です。",
      "反復測定なら、参加者や項目の重なりを考慮したモデルから差の区間を求めます。少人数や0、1に近い割合では正規近似が不十分なこともあります。",
    ],
    rNote: "「4組の正答者数から確率を予測する」のRの例で得た `p` と `d` を使います。区間は比較ごとの近似区間です。3つの区間を同時に覆う確率を95%に調整してはいません。",
    rCode: `interval <- function(w) {
  estimate <- 100 * sum(w * p)
  se <- 100 * sqrt(sum(w^2 * p * (1 - p) / d$total))
  estimate + c(0, -1.96, 1.96) * se
}
few <- c(-1, 1, 0, 0)
many <- c(0, 0, -1, 1)
print(round(interval(many - few), 1))`,
    readings: [{
      author: "Mize（2019）Sociological Science, 6, 81–117",
      title: "Best Practices for Estimating, Interpreting, and Presenting Nonlinear Interaction Effects",
      url: "https://sociologicalscience.com/articles-v6-4-81/",
      doi: "10.15195/v6.a4",
      guide: "図12と表3（104ページ）で、飲酒確率の4つの予測、男女それぞれでの子どもの有無による差、その差の差を順にたどれます。表の丸めた値から引き直すと末尾の桁がずれるので、計算には丸める前の値を使います。式（6）では共分散の項も確認できます。",
    }],
  },
  {
    t: "対象集団の構成に合わせて平均する",
    b: [
      "今度の問いは、経験の少ない人が80%、多い人が20%の集団では、条件差が平均で何ポイントになるかです。両条件に**同じ構成比**を当てはめて予測します。この操作を周辺標準化と呼びます。",
      "`share` は経験少の割合です。経験少の条件差に0.8、経験多の条件差に0.2を掛けて足します。比較のために、標本と同じ50%ずつの区間も求めます。",
      "では、経験のコード（0と1）の平均を予測に使っても同じでしょうか。後半で、群ごとの確率を平均した `standardized` と、経験のコードを0.2に固定して予測した `at_mean` を比べます。出力の最後の2行は、AとBの確率（%）、その差（ポイント）の順です。",
    ],
    code: `share = 0.8
@assert 0 <= share <= 1
weights = share .* few .+ (1 - share) .* many
println(round.(interval(weights), digits = 1))
println(round.(interval((few + many) ./ 2), digits = 1))

standardized = share .* p[1:2] .+ (1 - share) .* p[3:4]
grid = DataFrame(condition = [0, 1], experienced = 1 - share)
at_mean = predict(fit, grid)
for pair in (standardized, at_mean)
    a, b = pair
    println(round.(100 .* [a, b, b - a], digits = 1))
end`,
    out: `[17.0, 8.3, 25.7]
[20.0, 11.7, 28.3]
[18.0, 35.0, 17.0]
[14.7, 34.1, 19.4]`,
    a: [
      "80対20では0.8 × 15 + 0.2 × 25 = 17ポイント、50対50では20ポイントです。差の差の10ポイントは「群でどれほど違うか」、17ポイントは「この集団で平均するとどれほどか」に答えます。",
      "Aでは10%と50%を8対2で平均して18%、Bでは25%と75%から35%です。ところが経験を0.2に固定すると、ロジットを平均してから確率に戻すため、差は19.4ポイントです。経験は0か1で、0.2の人は実際にはいません。集団全体への問いには17ポイントを使います。",
      "ここでは構成比を既知の値として固定しています。別の調査から推定した構成比の誤差は含めていません。対象集団にも各群の予測が当てはまるかを確かめ、比較する両条件に各群のデータがあるかも確認します。",
    ],
    rNote: "Rでも経験群の順をそろえて同じ重みを使います。`interval`、`few`、`many` は差の差のページで作ったものです。",
    rCode: `share <- 0.8
weights <- share * few + (1 - share) * many
print(round(interval(weights), 1))
standardized <- share * p[1:2] + (1 - share) * p[3:4]
grid <- data.frame(condition = 0:1, experienced = 1 - share)
at_mean <- predict(fit, newdata = grid, type = "response")
for (pair in list(standardized, at_mean)) {
  print(round(100 * unname(c(pair, diff(pair))), 1))
}`,
    readings: [{
      author: "Muller & MacLehose（2014）International Journal of Epidemiology, 43, 962–970",
      title: "Estimating predicted probabilities from logistic regression: different methods correspond to different target populations",
      url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC4052139/",
      doi: "10.1093/ije/dyu029",
      guide: "表3で、身体活動が少ない群と多い群の過体重・肥満の割合の差（少−多）を比べましょう。同じモデルでも、対象者ごとの予測を平均すると12.2ポイント、共変量を最頻値に固定すると9.9ポイント、平均値に固定すると19.9ポイントです。それぞれ誰の予測でしょうか。",
    }],
  },
  {
    t: "結果表と本文に、同じ比較を書く",
    download: { path: "data/model-reading.bib", label: "教科書と論文の書誌情報18件を保存（BibTeX）" },
    b: [
      "Juliaで4行の表を保存します。列名の `pp` はパーセントポイントの略です。`first.` は各行の最初の値、`getindex.(rows, 2)` は各行の2番目の値を拾います。`share_few` は平均にだけ使った経験少の割合です。",
      "`interaction-report.csv` に丸める前の値を保存します。同名のファイルは上書きされます。ブラウザの表は、下で選んだ条件に合わせて小数第1位まで表示します。",
      "論文やレポートを書くときは、符号化、中心化、GLMM、交互作用、GAMMの各補講で紹介した文献をBibTeX形式でまとめて保存できます。原文で条件を確認し、自分の分析で参照した文献を引用します。",
    ],
    code: `using CSV
rows = [interval(w) for w in (few, many, many - few, weights)]
results = DataFrame(comparison = ["few", "many", "many_minus_few", "weighted"],
                    estimate_pp = first.(rows), lower_pp = getindex.(rows, 2),
                    upper_pp = last.(rows),
                    share_few = [missing, missing, missing, share])
CSV.write("interaction-report.csv", results)
println(size(results))`,
    out: "(4, 5)",
    interaction: "report",
    a: [
      "「平均する順番を比べる」を開き、経験少を100%にしてみましょう。全員が同じ経験群なら、どちらの順でも差は同じです。条件の向きを入れ替えると差の符号が逆になり、区間の下限と上限も符号を変えて入れ替わります。Juliaの例と照合するときは「B − A」と80%に戻します。今回の架空データから、説明文が正答率を変えたという因果関係までは判断できません。",
      "この例は1人1回答の二項GLMです。GLMMで同じ表を作るなら、参加者と項目のランダム効果を0に固定するか、分布で平均するかも表注に書きます。補講「sjPlotから学ぶGLMMの予測プロットと周辺効果」では、この選択によって28.0ポイントと24.1ポイントの違いが生じます。",
    ],
    relatedLesson: "glmm-predictions",
  },
];

const scripts = [
  { field: "code", ext: "jl", label: "Julia", setup: "DataFrames、GLM、CSVを使います。interaction-report.csv は上書きされます。" },
  { field: "rCode", ext: "R", label: "R", setup: "群別の予測確率の比較にはmarginaleffectsを使います。" },
];
pages[0].scripts = scripts.map(({ field, ext, label, setup }) => ({
  filename: "interaction-report." + ext,
  label,
  code: "# 条件差と交互作用を確率で報告する\n# " + setup + "\n\n" +
    pages.filter((p) => p[field]).map((p) => "# " + p.t + "\n" + p[field]).join("\n\n") + "\n",
}));

export default {
  id: "interaction-report",
  title: "交互作用を確率差で読み、結果表にまとめる",
  tag: "オッズ比と確率差を見比べ、差の差と重み付き平均を報告する",
  reflection: {
    question: "『経験の多い群で効果が10ポイント大きい』とだけ書かれています。どの情報を足しますか？",
    answer: "どの確率をどの向きで引いたか、群別の推定値、差の差とその区間を書きます。この例では正答確率のB−Aが経験少で15、経験多で25ポイント。差の差は10ポイントで、95%信頼区間は−6.6〜26.6ポイントです。どちらの群の差が大きいかは断定できません。",
  },
  pages,
  ex: [
    {
      k: "choice", afterPage: pages[0].t,
      q: "経験少ではAの正答率が10%、Bが25%です。正答率のB−Aをどう書きますか？",
      opts: ["15ポイント", "3倍", "25ポイント"], ans: 0,
      hint: "比を取るか、引き算をするかを選びます。",
      why: "25から10を引くと15ポイントです。3倍は正答オッズの比、25%はBの正答率です。",
    },
    {
      k: "choice", afterPage: pages[1].t,
      q: "積の係数を指数に戻すと1でした。どの量が両群で同じですか？",
      opts: ["条件Aの正答確率", "B対Aのオッズ比", "B−Aの確率差"], ans: 1,
      hint: "最後の値は、群ごとのオッズ比どうしを割ったものです。",
      why: "両群のオッズ比は3で、その比は1です。正答確率の差は15ポイントと25ポイントで異なります。",
    },
    {
      k: "fill", afterPage: pages[2].t,
      q: "群ごとの条件差が、経験少、経験多の順に入っています。経験多から経験少を引くように直しましょう。",
      code: `gap = [15.0, 25.0]
difference = 〔?〕
println(difference)`,
      initial: "gap[1] - gap[2]", show: "gap[2] - gap[1]",
      accept: ["gap[2] - gap[1]", "gap[2]-gap[1]", "gap[end] - gap[1]", "last(gap) - first(gap)", "only(diff(gap))"],
      before: "-10.0", after: "10.0", placeholder: "gap の2つの値を引く式",
      hint: "Juliaの先頭は1です。経験多は2番目にあります。",
      why: "25から15を引くと10ポイントです。逆向きなら符号が変わり、同じ数値でも伝える方向が変わります。",
    },
    {
      k: "choice", afterPage: pages[3].t,
      q: "差の差は10ポイント、95%信頼区間は−6.6〜26.6ポイントです。どう報告しますか？",
      opts: ["経験多で必ず差が大きい", "2群の差は等しいと確認できた", "推定では経験多の差が大きいが、区間には逆向きの値も含む"], ans: 2,
      hint: "下限と上限の符号を見比べます。",
      why: "0をまたぐ区間には負の値も正の値も含まれます。等しさを積極的に示すには、許容できる差の範囲などを決めた別の検討が必要です。",
    },
    {
      k: "choice", afterPage: pages[5].t,
      q: "経験少が80%の集団で正答確率のB−Aを平均して報告するなら、どの行を使いますか？",
      opts: ["経験のコードを0.2に固定した19.4ポイント", "差の差の10ポイント", "重み付き平均の17ポイント"], ans: 2,
      hint: "経験少と経験多の両方の差を、集団の構成に合わせて足します。",
      why: "15 × 0.8 + 25 × 0.2 = 17です。19.4は経験のコードを先に平均して予測した差、10は群どうしの違いです。",
    },
  ],
};
