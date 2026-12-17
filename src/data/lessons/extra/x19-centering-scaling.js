// https://juliastats.org/Statistics.jl/stable/
// https://dataframes.juliadata.org/stable/man/split_apply_combine/
export default {
  id: "centering-scaling",
  title: "中心化・標準化と参加者内・参加者間の違い",
  tag: "個人平均からのずれと、参加者どうしの平均の差を別々に求める",
  reflection: {
    question: "同じストレス得点6でも、普段3の人と普段8の人では、いつもより高い日と言えるでしょうか？",
    answer: "個人平均を引くと前者は+3、後者は−2です。普段より高いのは前者だけです。2人の普段の水準が違うことは、別の列で表します。",
  },
  pages: [
    {
      t: "0をどこに置くか決める",
      b: [
        "ストレスが高い日に反応が遅くなるかを調べます。1行は1人の1日分です。欠測のない5行で、S1の得点は2と4、S2は6、8、10でした。ストレス得点の0を平均的な日に移してみましょう。",
        "中心化は基準を引く操作です。実習用のフォルダでJuliaを起動し、`julia>` で、全5行の平均を引きます。`.-` は各要素から同じ数を引き、`mean` は平均を求めます。",
      ],
      code: `using Statistics
x = [2.0, 4.0, 6.0, 8.0, 10.0]
μ = mean(x)
println(μ)
println(x .- μ)
println(mean([mean(x[1:2]), mean(x[3:5])]))`,
      out: `6.0
[-4.0, -2.0, 0.0, 2.0, 4.0]
5.5`,
      a: [
        "1日1票なら平均は6です。S1の平均3とS2の平均8を1人1票で平均すると5.5です。観測回数が異なるので、どちらを基準にしたかを書きます。",
        "条件Aを0、Bを1とし、得点と条件の交互作用を入れます。得点から6を引けば、条件の係数は得点6でのBとAの差です。二項GLMMでロジットリンクを使う場合は対数オッズの差です。",
      ],
      rNote: "Rの `x - mean(x)` に対応するJuliaの式は `x .- mean(x)` です。Rの `scale(x, scale = FALSE)` は通常1列の行列を返し、ここでのJuliaの結果はベクトルです。",
    },
    {
      t: "自分の普段の値からのずれを求める",
      b: [
        "S2が6点だった日は全体平均と同じですが、本人にとってはどうでしょう？　個人平均中心化では、参加者ごとに基準を作ります。",
        "初回は `julia>` で `import Pkg; Pkg.activate(\".\"); Pkg.add(\"DataFrames\")` を実行します。次回からは同じフォルダで `import Pkg; Pkg.activate(\".\")` とします。`groupby` で参加者ごとに分け、`transform!` で元の表の各行にその人の平均を追加します。",
      ],
      code: `using DataFrames
days = DataFrame(id = ["S1", "S1", "S2", "S2", "S2"], x = x)
transform!(groupby(days, :id), :x => mean => :between)
days.within = days.x .- days.between
println(days.between)
println(days.within)
println([mean(g.within) for g in groupby(days, :id)])`,
      out: `[3.0, 3.0, 8.0, 8.0, 8.0]
[-1.0, 1.0, -2.0, 0.0, 2.0]
[0.0, 0.0]`,
      fig: {
        src: "figures/person-centering.svg",
        alt: "S1の2点と4点は平均3からそれぞれ−1、+1。S2の6点、8点、10点は平均8から−2、0、+2。",
        cap: "3行目の6点は、全体平均からは0、S2の平均からは−2です。各行で個人平均と偏差を足すと元の得点に戻ります。",
      },
      a: ["`between` は参加者間の違いを、`within` は同じ参加者内での日ごとの違いを表します。最後の行で、偏差の平均がどちらの参加者でも0になることを確かめます。", "欠測や除外があると平均が変わります。どの期間のどの日を平均に含めるか決めましょう。翌日の予測なら、その日より後に得た情報は使えません。"],
      rCode: `id <- c("S1", "S1", "S2", "S2", "S2")
x <- c(2, 4, 6, 8, 10)
between <- ave(x, id, FUN = mean)
print(between)
print(x - between)`,
      rNote: "Rなら `ave(x, id, FUN = mean)` で個人平均を元の行数に合わせられます。dplyrの `group_by(id)` と `mutate` の組にも対応します。",
    },
    {
      t: "標準偏差を単位にする",
      b: [
        "中心化した値を標準偏差で割るのが、ここでの標準化です。全5行の標本標準偏差を1単位とするz得点を作ります。`std` は既定で、偏差の二乗の和を「データ数 − 1」で割り、平方根を取ります。",
        "`σ` は学習データの標準偏差です。別の日の得点9にも、学習時と同じ平均 `μ` と標準偏差 `σ` を使います。`μ` と `σ` はコピーするか、Juliaでそれぞれ `\\mu` と `\\sigma` の後にTabを押して入力できます。",
      ],
      code: `σ = std(x)
z = (x .- μ) ./ σ
println(round(σ, digits = 3))
println(round.(z, digits = 3))
println(round((9 - μ) / σ, digits = 3))`,
      out: `3.162
[-1.265, -0.632, 0.0, 0.632, 1.265]
0.949`,
      a: ["得点9は学習時の平均より約0.95標準偏差高い値です。新しいデータで基準を計算し直すと、モデルが学んだ1単位とずれます。交差検証でも各回の学習部分から基準を求めます。", "全行が同じ値なら標準偏差は0です。1行だけなら標本標準偏差は定まりません。割る前に `isfinite(σ) && σ > 0` を確認します。個人ごとの標準偏差で割る場合は、同じ1点の変化でも人によって単位が変わります。"],
      rCode: `train <- scale(c(2, 4, 6, 8, 10))
z_new <- (9 - attr(train, "scaled:center")) / attr(train, "scaled:scale")
print(round(as.numeric(train), 3))
print(round(z_new, 3))`,
      rNote: "Rの `as.numeric(scale(x))` も、この欠測のない5行では同じz得点です。予測時は学習時の `scaled:center` と `scaled:scale` を保存して使います。",
    },
    {
      t: "参加者内と参加者間を別々に読む",
      readings: [{
        author: "Curran & Bauer（2011）Annual Review of Psychology, 62, 583–619",
        title: "The Disaggregation of Within-Person and Between-Person Effects in Longitudinal Models of Change",
        url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC3059070/",
        doi: "10.1146/annurev.psych.093008.100356",
        guide: "式（12）で、個人平均と各回の偏差に別々の傾きが付くことを確かめましょう。次に図9で、同じ観測点から水平な平均線と時間に沿った傾向線までのずれを見比べます。例えば、一番右の点は平均線より上、傾向線より下にあります。",
      }],
      b: [
        "反応時間を `rt` として、混合モデルの式を `rt ~ 1 + between + within + (1 | id)` とします。ここでは計算を追うため、参加者間の傾きを1点あたり3ミリ秒、参加者内を1ミリ秒と仮定します。5行から推定した値ではありません。",
        "まず普段の水準が3と8の人を、ともに普段どおりの日で比較します。参加者ごとのランダム切片は0と置きます。続いて、同じS2の6点の日と8点の日を比べます。",
        "最後に、別の人が試験に向けてストレスを記録した5日間を考えます。1日目の予想は1点で、毎日2点ずつ上がると仮定します。4日目の6点は高いでしょうか。全期間の本人の平均と、4日目の予想の両方からのずれを求めます。",
      ],
      code: `println(3 * (8 - 3))
println(1 * (0 - (-2)))

stress = [1, 2, 7, 6, 9]
day = 4
expected_today = 1 + 2 * (day - 1)
println(stress[day] - mean(stress))
println(stress[day] - expected_today)`,
      out: `15
2
1.0
-1`,
      a: [
        "最初の2行は反応時間の差です。参加者間では15ミリ秒、S2の偏差が−2から0に変わるときは2ミリ秒です。混合効果モデルの章では80人のデータで2つの傾きを推定します。",
        "最後の2行は得点のずれです。4日目の6点は、本人の平均5点より1点高く、その日の予想7点より1点低い値です。`within = 0` は「観測期間の本人の平均と同じ」を表します。時間に沿った変化があると、その日に予想される値とはずれます。",
        "実際のデータでは、まず人ごとに日付順に得点を見て、何を基準にしたいか考えます。個人平均を引いても、時間の傾向や睡眠時間など日々変わる要因の影響は残り得ます。",
      ],
      rNote: "RもJuliaも先頭は1です。`day` を3に変えて、3日目には2つの基準が一致することを確かめましょう。",
      rCode: `stress <- c(1, 2, 7, 6, 9)
day <- 4
expected_today <- 1 + 2 * (day - 1)
print(stress[day] - mean(stress))
print(stress[day] - expected_today)`,
    },
  ],
  ex: [
    {
      k: "choice", afterPage: "0をどこに置くか決める",
      q: "S1とS2に同じ重みを与えた平均はどれですか？",
      opts: ["5.5", "6", "8"], ans: 0,
      hint: "まず人ごとに平均を求めます。",
      why: "2人の平均は3と8です。合計を2で割ると5.5です。6は1日1票の平均です。",
    },
    {
      k: "choice", afterPage: "自分の普段の値からのずれを求める",
      q: "S2が6点の日の between と within は順にいくつですか？",
      opts: ["6と0", "8と2", "8と−2"], ans: 2,
      hint: "6、8、10の平均を求め、6から引きます。",
      why: "個人平均は8です。普段より2点低いので、偏差は−2です。",
    },
    {
      k: "choice", afterPage: "標準偏差を単位にする",
      q: "得点9の新しい1行を、学習済みモデルの入力にするには？",
      opts: ["新しい1行の平均と標準偏差で標準化する", "学習時の平均6と標準偏差を使う", "全行に9を加えて平均を更新する"], ans: 1,
      hint: "係数を推定したときの0の位置と1単位を保ちます。",
      why: "学習時の基準を使うと約0.949です。新しい1行だけでは標本標準偏差も定まりません。",
    },
    {
      k: "choice", afterPage: "参加者内と参加者間を別々に読む",
      q: "参加者内の傾きが1点あたり1ミリ秒です。S2の6点の日から10点の日への予測の変化は？",
      opts: ["4ミリ秒増える", "12ミリ秒増える", "変化しない"], ans: 0,
      hint: "同じ人で個人平均は変わりません。偏差の差を求めましょう。",
      why: "偏差は−2から+2に変わります。4点分の差に参加者内の傾き1を掛けます。",
    },
    {
      k: "fill",
      afterPage: "参加者内と参加者間を別々に読む",
      q: "S2が6点の日は、本人の普段の得点よりどれだけずれていますか？全員の平均が基準になっています。個人平均を記録した列を指定して直してください。",
      code: `using DataFrames, Statistics
days = DataFrame(id = ["S1", "S1", "S2", "S2", "S2"],
                 x = [2, 4, 6, 8, 10])
transform!(groupby(days, :id), :x => mean => :between)
days.within = days.x .- 〔?〕
println(days.within[3])`,
      initial: "mean(days.x)", show: "days.between", accept: ["days.between"],
      before: "0.0", after: "-2.0",
      placeholder: "その人の平均が入った列",
      hint: "`transform!` で各参加者の平均を付けた列を、`days.列名` で指定します。",
      why: "S2の平均は8点なので、この日は普段より2点低いと分かります。全5行の平均は6点です。参加者内のずれなら、それぞれの人の中で平均すると0になります。",
    },
  ],
};
