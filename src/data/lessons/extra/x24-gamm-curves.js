const pages = [
  {
    t: "はじめに速かった条件は、最後まで速い？",
    b: [
      "二つの表示方法AとBで、ボタンを押すまでの反応時間を比べます。架空の40人が1人60試行ずつ、AとBを30回ずつランダムな順で経験しました。欠測や除外はありません。反応時間はミリ秒（ms）で、短いほど速い反応です。",
      "第5試行と第50試行を比べましょう。二つの線は条件別に予測した平均反応時間です。**BからAを引く**と、Bのほうが速いときは負になります。「条件差」に切り替えて、符号と開きの大きさを確かめてください。",
    ],
    gamm: "means",
    download: { path: "data/gamm-grid.csv", label: "観測平均と予測の表を保存（gamm-grid.csv）" },
    a: [
      "序盤ではBのほうが短く、後半は2本の線が近づきます。60試行を一つの平均にすると、この変化が見えません。直線を当てると、どの試行でも変化の速さが一定だと仮定することになります。",
      "まず図と表示例だけで読めます。手元ではCSVとJuliaの実習ファイルを同じ空のフォルダに保存し、そこでJuliaを起動します。初回は `julia>` で `import Pkg; Pkg.activate(\".\"); Pkg.add([\"CSV\", \"DataFrames\"])` を実行します。次からは `import Pkg; Pkg.activate(\".\")` で同じ環境を開けます。",
      "一括実行は `include(\"gamm-curves.jl\")`、少しずつ試すときは次のページから同じセッションに順に入力します。Juliaでは平滑化と、配布した予測表からの比較を行います。元の2,400試行を生成してモデルを推定する手順はR欄で試せます。",
    ],
    readings: [{
      author: "Miwa & Baayen（2021）Bilingualism: Language and Cognition, 24, 825–832",
      title: "Nonlinearities in bilingual visual word recognition: An introduction to generalized additive modeling",
      url: "https://www.cambridge.org/core/product/identifier/S1366728921000079/type/journal_article",
      doi: "10.1017/S1366728921000079",
      guide: "図2の横軸は標準化した試行順、下段は非語から実在語を引いた差です。縦軸は −1000/反応時間 の尺度です。図4ではミリ秒に戻り、速い反応と遅い反応を分位点で見ます。早い試行と速い反応を区別しましょう。",
    }],
  },
  {
    t: "1行は1人の記録か、同じ試行のまとめか",
    b: [
      "元データの1行は1人の1試行です。配布表は試行番号ごとにまとめた60行で、`n_a` と `n_b` は各条件の人数、`raw_a` と `raw_b` はその人たちの観測平均です。例えば `g.raw_a[5]` は列 `raw_a` の5行目を取り出します。",
      "行番号を試行番号として使えるよう、`@assert` で1から60まで順に並んでいるか確かめます。`.+` は同じ行の値を足し、`all` は全行で条件を満たすかを調べます。",
    ],
    code: `using CSV, DataFrames
g = CSV.read("gamm-grid.csv", DataFrame)
@assert g.trial == 1:60
@assert all(g.n_a .+ g.n_b .== 40)
println(sum(g.n_a .+ g.n_b))
println([g.n_a[5], g.n_b[5]])
println(round.([g.raw_a[5], g.raw_b[5]], digits = 1))`,
    out: `2400
[21, 19]
[596.7, 565.0]`,
    a: [
      "第5試行ではAが21人、Bが19人です。全員が両条件を経験しますが、同じ人が第5試行で両方の表示を見たわけではありません。この試行の観測平均の差には、どの人がどちらを見たかも影響します。",
      "別の実習で使った12行の rt_data.csv には試行番号がありません。並び順を実験の順序と仮定せず、ここでは提示順を記録した別の模擬実験を使います。",
    ],
    rNote: "元データから試す場合は、Rで mgcv を用意します。未導入なら R の > で `install.packages(\"mgcv\")` を実行します。R欄を順に実行するか、別の作業フォルダで `source(\"gamm-curves.R\")` を実行します。同名の gamm-grid.csv は上書きします。生成式ではBの時間を序盤ほど短くし、参加者ごとに速さと条件差を変えています。",
    rCode: `# 各参加者は60試行。AとBを30回ずつ、順番を変えて提示する
library(mgcv)
set.seed(89)
n <- 40
d <- expand.grid(trial = 1:60, id = factor(1:n))
d$cond <- factor(replicate(n, sample(rep(c("A", "B"), each = 30))),
                 levels = c("A", "B"))
d$z <- ifelse(d$cond == "B", 0.5, -0.5)
d$rt <- 500 + 140 * exp(-(d$trial - 1) / 13) -
  55 * (d$cond == "B") * exp(-(d$trial - 1) / 12) +
  rnorm(n, 0, 35)[d$id] + d$z * rnorm(n, 0, 15)[d$id] +
  rnorm(nrow(d), 0, 28)
counts <- table(d$trial, d$cond)
observed <- with(d, tapply(rt, list(trial, cond), mean))
print(range(counts))`,
  },
  {
    t: "基礎　折れ曲がりにどれだけ罰則をかけるか",
    b: [
      "一般化加法モデル（GAM）は、説明変数ごとの滑らかな関数などを足して予測します。まずJuliaで、Aの観測平均に沿う線を滑らかにする仕組みを試します。ここでは全試行を同じ重みで扱い、個人差はまだ考えません。",
      "隣り合う3点が 600、580、560 なら変化量は −20、−20 で、その差は0です。600、580、590 なら −20、+10 で、差は30です。この**二階差分**を二乗して足し、観測値とのずれの二乗和に加えます。罰則の強さが λ（ラムダ）です。",
      "行列の部分は読み飛ばしても構いません。`I` から作る単位行列の行に2回 `diff` をかけると、二階差分を取る行列 D ができます。`D'` は転置、`\\` は連立方程式を解く演算です。S は元の値を滑らかな値に変換します。",
    ],
    fig: {
      src: "figures/gamm-smoothing.svg",
      alt: "Aの平均反応時間の灰色の折れ線に、λが10の実線と10,000の破線を重ねた図。破線では序盤の急な低下も緩やかになる。",
      cap: "同じ60点でλだけを変えました。灰色は観測平均を結んだ線、緑の実線と茶色の破線はJuliaで平滑化した結果です。序盤と第50試行付近の違いを見比べてください。",
    },
    code: `using LinearAlgebra
function smooth_means(y, λ)
    n = length(y)
    unit = Matrix{Float64}(I, n, n)
    D = diff(diff(unit, dims = 1), dims = 1)
    S = (unit + λ * D' * D) \\ unit
    return S * y, tr(S)
end

for λ in (0, 10, 10000)
    curve, edf = smooth_means(g.raw_a, λ)
    println(round.([edf, curve[5], curve[50]], digits = 1))
end`,
    out: `[60.0, 596.7, 512.7]
[13.3, 598.6, 502.7]
[3.1, 590.7, 494.1]`,
    a: [
      "順に実効自由度（edf）、第5試行、第50試行の値です。Sの対角成分の和 `tr(S)` がこの平滑化の自由度です。λが0なら60点をすべて通り、大きくすると細かな上下が減り、直線に近づきます。λを100に変え、自由度が約7.8になるか試しましょう。",
      "次のモデルは少数の基本的な曲線（基底関数）を重み付きで足すスプラインを使います。`k` は表現に使える基底の数、λは滑らかさの調整、edfは推定結果の柔軟さです。ここで試した二階差分のλの値をそのまま移すことはできません。",
    ],
    readings: [{
      author: "Pedersen ほか（2019）PeerJ, 7, e6876",
      title: "Hierarchical generalized additive models in ecology: an introduction with mgcv",
      url: "https://peerj.com/articles/6876/",
      doi: "10.7717/peerj.6876",
      guide: "図2で同じ点に引いた線を比べ、図3で色のついた基底が黒い曲線にどう足し合わされるかを追います。図4では全体の形を共有することと、平滑化の強さを共有することを区別してください。",
    }],
  },
  {
    t: "実践　個人差を含むGAMMから条件差を作る",
    b: [
      "GAMに参加者ごとのずれなどのランダム効果を加えたものが一般化加法混合モデル（GAMM）です。この例では反応時間に正規分布・恒等リンクを使い、**全体の切片 ＋ 条件の高さの差 ＋ 条件別の試行曲線 ＋ 個人ごとの速さと条件差のずれ**で平均を表します。",
      "配布表の `a` と `b` は、個人ごとのずれをどちらも0にした平均の予測です。ここではずれを足すだけで、その分布の平均も0なので、個人差の分布で平均した予測と一致します。ロジットから確率に戻す場合は一般に一致しません。",
      "Juliaで同じ行どうしを `.-` で引きます。出力はA、B、B−Aの順です。引き算を済ませてから小数第1位に丸めます。",
    ],
    code: `gap = g.b .- g.a
for i in (5, 50)
    println(round.([g.a[i], g.b[i], gap[i]], digits = 1))
end`,
    out: `[599.1, 560.7, -38.4]
[500.3, 497.9, -2.4]`,
    a: [
      "第5試行の予測はAが599.1 ms、Bが560.7 msで、Bが38.4 ms短いという推定です。先ほどの観測平均とは異なり、周囲の試行の情報も使い、参加者の違いも考慮しています。",
      "Rの式では `cond` が条件間の一定の高さの差、`s(trial, by = cond)` が条件別に中心化した平滑項です。平滑項だけの図で0を通るのは、その項の寄与が0という意味です。平滑項の検定が有意でも、直線からのずれや2条件の違いが確認できたとは限りません。",
      "参加者別の切片は速さの違い、参加者別の傾きはB−Aの違いを表し、この二つは独立と仮定します。ここでは曲がり方は同じ条件の全員に共通です。人によって慣れ方まで異なる場合は、個人別の曲線も候補になります。",
    ],
    rNote: "Rの mgcv で、滑らかさを制限付き最尤法（REML）で推定します。z はAで−0.5、Bで+0.5です。bs = \"re\" の2項で参加者の切片と z の傾きを表します。k = 10 で条件別のedfは約7.09と5.27です。末尾は個人ごとに隣り合う残差の相関を調べる例です。",
    rCode: `fit_model <- function(k) {
  gam(rt ~ cond + s(trial, by = cond, k = k) +
        s(id, bs = "re") + s(id, by = z, bs = "re"),
      data = d, method = "REML")
}
fit <- fit_model(10)
print(summary(fit)$s.table)
lag1 <- function(x) cor(head(x, -1), tail(x, -1))
print(range(sapply(split(residuals(fit), d$id), lag1)))`,
    relatedLesson: "glmm-predictions",
  },
  {
    t: "2本の曲線を引いた差に区間を付ける",
    b: [
      "同じモデルから得たAとBの予測は、共通の係数の影響を受けます。例えば切片が上がると両方とも高くなりますが、引くとその分は消えます。",
      "予測平均の推定分散を `var_a` と `var_b`、二つが一緒に動く度合いを `cov_ab`（共分散）とします。差の分散は二つの分散の和から共分散の2倍を引いた値です。その平方根が標準誤差です。",
      "差の上下に標準誤差の1.96倍を取り、試行ごとの近似95%区間を作ります。最後に、第5試行で共分散を使った場合と、無視した場合の標準誤差を比べます。",
    ],
    code: `v = g.var_a .+ g.var_b .- 2 .* g.cov_ab
interval(x, se) = [x, x - 1.96 * se, x + 1.96 * se]
for i in (5, 50)
    println(round.(interval(gap[i], sqrt(v[i])), digits = 1))
end
println(round.([sqrt(v[5]), sqrt(g.var_a[5] + g.var_b[5])], digits = 1))`,
    out: `[-38.4, -46.0, -30.8]
[-2.4, -9.9, 5.0]
[3.9, 8.7]`,
    gamm: "gap",
    a: [
      "第5試行の標準誤差は3.9 msです。この例では共分散が正なので、無視すると8.7 msと大きく見積もります。共分散が負なら逆になります。",
      "帯はモデル係数の近似事後分布に基づきます。各試行での平均の差の不確かさを示し、個々の反応時間の予測範囲や60試行を同時に覆う区間とは異なります。帯が初めて0に触れた試行を「効果が消えた時点」と解釈することはできません。",
    ],
    rNote: "lpmatrix は各列の係数に掛ける重みを返します。個人差の項を除いた行列 A、B に係数を掛けて予測し、同じ係数の共分散行列 V から表の各列を作ります。unconditional = TRUE で平滑化パラメータの推定の不確かさも近似的に含めます。cov_5 は次のページで使う列です。",
    rCode: `predict_grid <- function(model) {
  grid <- expand.grid(trial = 1:60, cond = levels(d$cond), id = levels(d$id)[1])
  grid$z <- ifelse(grid$cond == "B", 0.5, -0.5)
  X <- predict(model, grid, type = "lpmatrix", exclude = c("s(id)", "s(id):z"))
  A <- X[grid$cond == "A", ]
  B <- X[grid$cond == "B", ]
  D <- B - A
  V <- vcov(model, unconditional = TRUE)
  cov_rows <- function(L, R) rowSums((L %*% V) * R)
  data.frame(trial = 1:60, n_a = counts[, "A"], n_b = counts[, "B"],
             raw_a = observed[, "A"], raw_b = observed[, "B"],
             a = drop(A %*% coef(model)), b = drop(B %*% coef(model)),
             var_a = cov_rows(A, A), var_b = cov_rows(B, B),
             cov_ab = cov_rows(A, B), cov_5 = drop(D %*% V %*% D[5, ]))
}
g <- predict_grid(fit)
write.csv(g, "gamm-grid.csv", row.names = FALSE)`,
    readings: [{
      author: "Wieling（2018）Journal of Phonetics, 70, 86–116",
      title: "Analyzing dynamic phonetic data using generalized additive mixed modeling: A tutorial focusing on articulatory differences between L1 and L2 speakers of English",
      url: "https://doi.org/10.1016/j.wocn.2018.03.002",
      doi: "10.1016/j.wocn.2018.03.002",
      guide: "図20の上下で、一定の高さの差を含めると帯がどう変わるかを見ます。図21右は、二つの語の差をさらに母語群間で引いた曲線です。発話内で正規化した時間と、この実習の試行番号は別の軸です。",
    }],
  },
  {
    t: "発展　序盤から後半にかけて差は変わったか",
    b: [
      "第5試行では区間が0を含まず、第50試行では含みました。これだけで差が変化したと言えるでしょうか。比較したい2時点をあらかじめ第5・第50試行と決めた例として、**第50試行のB−A から 第5試行のB−A を引いた値**を調べます。",
      "`cov_5[i]` は第i試行と第5試行の条件差の推定値どうしの共分散です。今度は異なる試行の間で、先ほどと同じ分散の公式を使います。",
    ],
    code: `change = gap[50] - gap[5]
se_change = sqrt(v[50] + v[5] - 2 * g.cov_5[50])
println(round.(interval(change, se_change), digits = 1))`,
    out: "[36.0, 27.9, 44.0]",
    gamm: "change",
    a: [
      "報告例　平均反応時間の条件差（B−A）は、第5試行の−38.4 msから第50試行の−2.4 msへ、36.0 ms増加した（変化量の近似95%区間 27.9〜44.0 ms）。Bが速い方向の開きは小さくなった。",
      "この比較だけでは、差が毎回縮んだか、慣れが原因かまでは分かりません。図を動かして見つけた時点の比較は探索として扱います。基底数 k を10から20に増やすと、同じ2時点の変化は34.9 msになりました。",
      "実際の分析では残差も参加者ごとに試行順で確認します。同じ系列の離れた時点の値どうしの相関を自己相関と呼びます。この例で隣り合う残差の相関は人によって約−0.25〜0.27でした。これだけで独立とは判断できません。さらに離れた試行、休憩や欠測も確認します。毎試行で系列を切ると隣接する組がなくなります。",
    ],
    rNote: "先ほどの表を使います。最後の行では k を増やして再推定し、同じ比較の感度を確認します。k は条件別曲線の表現の上限を左右します。基底を増やしても、試行どうしの依存の問題は別に残ります。",
    rCode: `compare_trials <- function(grid) {
  gap <- grid$b - grid$a
  v <- grid$var_a + grid$var_b - 2 * grid$cov_ab
  delta <- gap[50] - gap[5]
  se <- sqrt(v[50] + v[5] - 2 * grid$cov_5[50])
  c(delta, delta - 1.96 * se, delta + 1.96 * se)
}
print(round(compare_trials(g), 1))
print(round(compare_trials(predict_grid(fit_model(20))), 1))`,
    readings: [{
      author: "Baayen ほか（2017）Journal of Memory and Language, 94, 206–234",
      title: "The cave of shadows: Addressing the human factor with generalized additive mixed models",
      url: "https://doi.org/10.1016/j.jml.2016.11.006",
      doi: "10.1016/j.jml.2016.11.006",
      guide: "図15を縦に読みます。上は対数読解時間の自己相関、中央は試行ごとの記録、下はモデルの残差の自己相関です。参加者265と183を比べると、同じ補正を施しても残る依存が異なることが分かります。",
    }],
    relatedLesson: "interaction-report",
  },
  {
    t: "5段階の評定では、どの確率を読む？",
    relatedLesson: "eye-samples",
    download: { path: "data/model-reading.bib", label: "統計と視線計測の文献18件を保存（BibTeX）" },
    b: [
      "ここからは別の例です。ポーランド語の文の自然さを1〜5で評定します。順番はありますが、1と2の間隔が4と5の間隔と同じとは限りません。",
      "BaayenとDivjakの順序GAMMでは、滑らかな関数などで予測する潜在的な位置に対して境界を置き、各段階に入る確率を求めます。Rの mgcv で `family = ocat(R = 5)` を使った例です。論文の応答尺度の予測表から先頭の1行を使います。",
      "`argmax` は最大値の位置を返します。最も出やすい評定が何かと、4以上になる確率がいくらかを別々に答えましょう。",
    ],
    code: `p = [0.15171462, 0.2283742, 0.2763259, 0.2176323, 0.12595301]
@assert isapprox(sum(p), 1; atol = 1e-6)
println(argmax(p))
println(round.(100 .* [p[3], sum(p[4:5])], digits = 1))`,
    out: `3
[27.6, 34.4]`,
    a: [
      "最も確率が高い評定は3で27.6%。一方、4以上の確率は4の確率と5の確率を足して34.4%です。潜在尺度上の曲面の値を四捨五入しても、この確率は得られません。",
      "自分で試すなら「2以下」の確率を求めてください。先頭2個を足し、最後に丸めると38.0%です。条件を比べるときも、同じ基準で各条件の確率を求めてから引きます。",
    ],
    readings: [{
      author: "Baayen & Divjak（2017）Each venture, a new beginning, 39–56",
      title: "Ordinal GAMMs: A new window on human ratings",
      url: "https://quantling.org/~hbaayen/publications/BaayenDivjak2017.pdf",
      guide: "図1の濃淡は潜在尺度の部分効果です。図の下で type=\"response\" の出力を探し、1行目の5個の値を照合しましょう。図2は最も確率が高い評定と実測の対応で、元データ内の一致率です。",
    }],
  },
];

pages[0].scripts = [
  ["Julia", "jl", "CSVとDataFramesを使います。gamm-grid.csv を保存したフォルダで実行します。", "code"],
  ["R", "R", "mgcvを使います。作業フォルダの gamm-grid.csv は上書きされます。", "rCode"],
].map(([label, ext, setup, field]) => ({
  filename: "gamm-curves." + ext, label,
  code: "# 練習に伴う反応時間の変化\n# " + setup + "\n\n" +
    pages.filter(p => p[field]).map(p => "# " + p.t + "\n" + p[field]).join("\n\n") + "\n",
}));

export default {
  id: "gamm-curves",
  title: "GAM・GAMMで反応時間の曲線を比べる",
  tag: "平滑化を試し、試行ごとの条件差とその変化に区間を付ける",
  reflection: {
    question: "『最初は差があり、後半は差がなかった』という報告をどう書き換えますか？",
    answer: "比較の向きと試行番号を示し、二つの時点の条件差を直接引きます。B−Aは第5試行から第50試行へ36.0 ms増え、近似95%区間は27.9〜44.0 msです。第50試行で区間が0を含んでも、差がないと確定はできません。",
  },
  pages,
  ex: [
    {
      k: "choice", afterPage: pages[0].t,
      q: "Aの予測が600 ms、Bが560 msの試行で、B−Aはどう読めますか？",
      opts: ["−40 msでBが速い", "40 msでBが速い", "−40 msでAが速い"], ans: 0,
      hint: "反応時間は短いほうが速い反応です。",
      why: "560 − 600 = −40 です。差の向きを先に決めると、符号からどちらが速いかが分かります。",
    },
    {
      k: "choice", afterPage: pages[2].t,
      q: "同じ60点の観測平均に二階差分の罰則を強くかけると、何が起きますか？",
      opts: ["実効自由度が増える", "参加者数が減る", "曲線が直線に近づく"], ans: 2,
      hint: "一定の傾きで進むとき、隣り合う変化量の差は0です。",
      why: "二階差分の大きな箇所ほど強く抑えられます。データの件数は変わりません。",
    },
    {
      k: "fill", afterPage: pages[3].t,
      q: "全試行を平均してしまったコードを直し、各試行のB−Aをベクトルで返しましょう。",
      code: `using Statistics
a = [600, 510, 500]
b = [560, 505, 503]
gap = 〔?〕
println(gap)`,
      initial: "mean(b) - mean(a)", show: "b .- a",
      accept: ["b .- a", "b.-a", "b - a", "b-a"], before: "-14.0", after: "[-40, -5, 3]",
      placeholder: "b と a の同じ位置を引く式",
      hint: "同じ長さのベクトルです。平均を取る前の値を使います。",
      why: "先に平均すると最後に符号が変わることが見えません。同じ長さのベクトルなら b - a でも同じ結果です。",
    },
    {
      k: "choice", afterPage: pages[4].t,
      q: "同じモデルから予測したAとBの推定値に正の共分散があります。これを無視するとどうなりますか？",
      opts: ["差が必ず0になる", "差の標準誤差を大きく見積もる", "差の符号が反転する"], ans: 1,
      hint: "差の分散を計算するとき、正の値の2倍を引きます。",
      why: "共分散を引き忘れると分散を大きく見積もります。差の推定値そのものは変わりません。",
    },
    {
      k: "choice", afterPage: pages[5].t,
      q: "第5試行と第50試行で条件差が変わったかを調べる比較はどれですか？",
      opts: ["50回目のBから5回目のAを引く", "各試行の区間が0を含むかだけを比べる", "50回目のB−Aから5回目のB−Aを引く"], ans: 2,
      hint: "それぞれの試行で条件をそろえて引き、もう一度引きます。",
      why: "時点間で二つの差を直接比べ、その共分散を使って区間を付けます。点ごとの区間から変化の有無は判断できません。",
    },
    {
      k: "choice", afterPage: pages[6].t,
      q: "5段階の評定で「4以上」の予測確率を求めるにはどうしますか？",
      opts: ["4と5の確率を足す", "最も確率が高い評定だけを残す", "潜在尺度の値を四捨五入する"], ans: 0,
      hint: "4と5のどちらかに該当する確率です。",
      why: "一つの回答が4と5を同時に取ることはないので、同じ条件での二つの確率を合計します。",
    },
  ],
};
