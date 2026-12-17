### A Pluto.jl notebook ###
# v1.0.3

using Markdown
using InteractiveUtils

# ╔═╡ da7aca01-0000-11f1-9a01-000000000001
begin
    using DataFrames, Random, Statistics, Distributions, GLM, HypothesisTests
    using CategoricalArrays, StatsModels, StatsPlots, StatsBase
    using LinearAlgebra
    finite_number_nb4(x) = x isa Real && !(x isa Bool) && isfinite(x)
    finite_vector_nb4(x, n) = x isa AbstractVector && length(x) == n &&
        all(finite_number_nb4, x)

    function valid_histogram_nb4(p, data)
        p isa Plots.Plot && length(p.subplots) == 1 && length(p.series_list) == 2 || return false
        bins = p.series_list[1][:bins]
        valid_bins = (bins isa Integer && !(bins isa Bool) && 1 <= bins <= 10_000) ||
            (bins isa Symbol && bins in (:auto, :sturges, :sqrt, :rice, :scott, :fd)) ||
            (bins isa AbstractVector && 2 <= length(bins) <= 10_001 &&
             all(finite_number_nb4, bins) && all(diff(bins) .> 0) &&
             first(bins) <= minimum(data) && last(bins) > maximum(data))
        valid_bins || return false
        previous = Plots.isplotnull() ? p : Plots.current()
        reference = try
            histogram(data; bins)
        finally
            Plots.current(previous)
        end
        # Plots 1.xの描画系列と軸設定を照合する
        return all(isequal(a[k], b[k]) for (a, b) in zip(p.series_list, reference.series_list)
                   for k in (:seriestype, :x, :y, :primary)) &&
               all(isequal(p[1][axis][k], reference[1][axis][k]) for axis in (:xaxis, :yaxis)
                   for k in (:scale, :flip, :discrete_values, :continuous_values))
    end

    function valid_logistic_nb4(m, data)
        m isa StatsModels.TableRegressionModel{<:GeneralizedLinearModel} &&
        Distributions.Distribution(m.model) <: Binomial && GLM.Link(m.model) isa LogitLink &&
        coefnames(m) == ["(Intercept)", "study"] &&
        modelmatrix(m) == hcat(ones(nrow(data)), data.study) &&
        response(m) == data.correct && finite_vector_nb4(coef(m), 2) &&
        0.9 <= coef(m)[2] <= 1.3 &&
        # GLM 1.9の応答構造で、課題では使わないoffset・非単位の重みを除く。
        isempty(m.model.rr.offset) && all(==(1), m.model.rr.wts)
    end
end

# ╔═╡ da7aca02-0000-11f1-9a01-000000000002
md"""
# NB4: 関連と一般線形モデル編の演習ノート

**最初に試すこと**　同じ強さの関連をもつ集団から20人ずつ選ぶと、相関係数はどれくらい揺れるでしょうか。課題1で1000回分の結果を図にします。課題2に進む前に、人数を増やすと図の幅がどう変わるか予想してみましょう。

**はじめてのJulia — STEP 4（「相関係数の標本変動」から「ロジスティック回帰」まで）の実践編**です。

`# TODO` のセルを書きかえて、下の判定セルが ✅ になったらクリアです。今回も読みこむデータはありません。**真の値を決めてデータを生成し、モデルでどこまで復元できるか**——レッスンでやった往復を、パラメータを変えながら自分の手で確かめます。

作図パッケージを含むので、初回の準備には数分〜10分以上かかることがあります。

!!! tip "Pluto の約束ごと"
    1つのセルに書ける式は1つです。複数の処理は `( 式; 式 )` か `begin ... end` で囲みます。今回の課題はすべて1式で書けます。
"""

# ╔═╡ da7aca03-0000-11f1-9a01-000000000003
md"""
## 課題1: 標本相関の分布を目で見る（「相関係数の標本変動」）

「相関係数の標本変動」の `cor_once` と、明示RNGで1000回まわす `cor_sims` を下に用意しました。`cor_sims(20)` の1000個の相関係数を、「探索の可視化」で扱ったヒストグラムにしましょう。

横軸を相関係数、縦軸を度数にし、棒は標準設定のまま使います。`bins = 30`は目安で、別の正の整数や自動設定、全観測を含む境界列でも構いません（判定は最大1万区間）。区間ごとの度数を元データと照合します。色・タイトル・凡例・軸ラベルは自由です。
"""

# ╔═╡ da7aca04-0000-11f1-9a01-000000000004
begin
    function cor_once(rng, n; rho = 0.3)
        mv = MvNormal([0.0, 0.0], [1.0 rho; rho 1.0])
        X  = rand(rng, mv, n)
        return cor(X[1, :], X[2, :])
    end
    function cor_sims(n; nsim = 1000)
        rng = Xoshiro(2026)
        return [cor_once(rng, n) for _ in 1:nsim]
    end
end

# ╔═╡ da7aca05-0000-11f1-9a01-000000000005
h1 = missing # TODO: cor_sims(20) をヒストグラムに(bins = 30 くらい)

# ╔═╡ da7aca06-0000-11f1-9a01-000000000006
if h1 === missing
    md"⏳ `histogram(cor_sims(20), bins = 30, legend = false)` の形です。"
elseif valid_histogram_nb4(h1, cor_sims(20))
    md"✅ **正解!** 区間と度数が`cor_sims(20)`に対応しています。真の相関が0.3でも、n=20の標本相関はマイナス側まで揺れる様子を確認しましょう。"
else
    md"🤔 `histogram(cor_sims(20), bins = 30, legend = false)`を確認しましょう。相関係数を横軸、度数を縦軸にし、nや反復数を変えていないかも確認してください。"
end

# ╔═╡ da7aca07-0000-11f1-9a01-000000000007
md"""
## 課題2: n を増やすと、揺れはどれだけ締まるか（「相関係数の標本変動」）

標本相関のばらつきを標準偏差 `std` で測ります。n = 10, 50, 200 のそれぞれについて `std(cor_sims(n))` を並べた配列 `spreads` を作りましょう。「内包表記」で1式です。
"""

# ╔═╡ da7aca08-0000-11f1-9a01-000000000008
spreads = missing # TODO: [std(cor_sims(n)) for n in [10, 50, 200]]

# ╔═╡ da7aca09-0000-11f1-9a01-000000000009
if spreads === missing
    md"⏳ `[std(cor_sims(n)) for n in [10, 50, 200]]` です。"
elseif finite_vector_nb4(spreads, 3) &&
       0.22 <= spreads[1] <= 0.40 && 0.09 <= spreads[2] <= 0.17 &&
       0.045 <= spreads[3] <= 0.085 && issorted(spreads, rev = true)
    md"""✅ **正解!** ばらつきは $(round(spreads[1], digits = 2)) → $(round(spreads[2], digits = 2)) → $(round(spreads[3], digits = 2)) と締まっていきます。

    n を4倍にしても揺れは半分にしかなりません。相関をあてにするには、思ったより大きな n が要るのです。"""
elseif spreads isa AbstractVector && length(spreads) == 3
    md"🤔 値が想定の範囲外です。n の順は [10, 50, 200]、真の相関は 0.3 のままにしていますか?"
else
    md"🤔 3つの数の配列にしましょう。`[std(cor_sims(n)) for n in [10, 50, 200]]` の形です。"
end

# ╔═╡ da7aca23-0000-11f1-9a01-000000000023
md"""
## 課題3: 尺度に応じて関連指標を選ぶ（「尺度に応じた関連指標」）

下のデータについて、2値×連続の点双列相関、2値×2値のφ係数、連続×連続のSpearman順位相関を計算し、NamedTuple `scale_rs` に入れましょう。

点双列とφは `cor`、SpearmanはStatsBaseの `corspearman` を使います。
"""

# ╔═╡ da7aca24-0000-11f1-9a01-000000000024
begin
    scale_group = repeat([0, 1], inner = 40)
    scale_score = 500 .+ 30 .* scale_group .+
                  rand(Xoshiro(2701), Normal(0, 50), 80)
    scale_binary_x = vcat(fill(1, 40), fill(0, 60))
    scale_binary_y = vcat(fill(1, 30), fill(0, 10), fill(1, 15), fill(0, 45))
    scale_rank_x = collect(1.0:10.0)
    scale_rank_y = scale_rank_x .^ 3
end

# ╔═╡ da7aca25-0000-11f1-9a01-000000000025
scale_rs = missing # TODO: (point_biserial = ..., phi = ..., spearman = ...)

# ╔═╡ da7aca26-0000-11f1-9a01-000000000026
if scale_rs === missing
    md"⏳ `(point_biserial = cor(scale_group, scale_score), phi = cor(scale_binary_x, scale_binary_y), spearman = corspearman(scale_rank_x, scale_rank_y))` の形です。"
elseif scale_rs isa NamedTuple &&
       hasproperty(scale_rs, :point_biserial) && hasproperty(scale_rs, :phi) &&
       hasproperty(scale_rs, :spearman) &&
       all(k -> finite_number_nb4(getproperty(scale_rs, k)), (:point_biserial, :phi, :spearman)) &&
       isapprox(scale_rs.point_biserial, 0.282; atol = 0.002) &&
       isapprox(scale_rs.phi, 0.492; atol = 0.002) &&
       isapprox(scale_rs.spearman, 1.0; atol = 1e-12)
    md"""✅ **正解!** 点双列は約0.282、φは約0.492、Spearmanは1.0です。

    すべて「相関」でも、観測尺度と問いが違います。係数名だけでなく、どの列のどの尺度上の関連かを報告しましょう。"""
elseif scale_rs isa NamedTuple
    md"🤔 NamedTupleはできています。点双列とφには `cor`、Spearmanには `corspearman` を使い、対応する列を確認してください。"
else
    md"🤔 3つの名前付き要素を持つNamedTupleにしましょう。"
end

# ╔═╡ da7aca35-0000-11f1-9a01-000000000035
md"""
## 課題3A: 2×2表の検定と効果量を分ける（「尺度に応じた関連指標」）

行をtraining／control、列をevent／no eventと固定したクロス集計表です。Pearsonの独立性カイ二乗検定のp値、符号付きφ係数、training−controlのリスク差、training対controlの標本オッズ比をNamedTuple `cross_summary` に入れましょう。

行や列を入れ替えると方向付き効果量は反転または逆数になります。行列の向きをコメントから消さないでください。
"""

# ╔═╡ da7aca36-0000-11f1-9a01-000000000036
begin
    cross_table = [18 7; 9 16] # 行=training/control, 列=event/no event
    cross_a, cross_b = cross_table[1, 1], cross_table[1, 2]
    cross_c, cross_d = cross_table[2, 1], cross_table[2, 2]
    cross_chisq = ChisqTest(cross_table)
    cross_risk_training = cross_a / (cross_a + cross_b)
    cross_risk_control = cross_c / (cross_c + cross_d)
end

# ╔═╡ da7aca37-0000-11f1-9a01-000000000037
cross_summary = missing # TODO: (p = ..., phi = ..., risk_difference = ..., odds_ratio = ...)

# ╔═╡ da7aca38-0000-11f1-9a01-000000000038
if cross_summary === missing
    md"""⏳ 次の4量を計算します。

    - `p = pvalue(cross_chisq)`
    - `phi = (cross_a * cross_d - cross_b * cross_c) / sqrt((cross_a + cross_b) * (cross_c + cross_d) * (cross_a + cross_c) * (cross_b + cross_d))`
    - `risk_difference = cross_risk_training - cross_risk_control`
    - `odds_ratio = (cross_a * cross_d) / (cross_b * cross_c)`
    """
elseif cross_summary isa NamedTuple &&
       hasproperty(cross_summary, :p) && hasproperty(cross_summary, :phi) &&
       hasproperty(cross_summary, :risk_difference) &&
       hasproperty(cross_summary, :odds_ratio) &&
       all(k -> finite_number_nb4(getproperty(cross_summary, k)), (:p, :phi, :risk_difference, :odds_ratio)) &&
       isapprox(cross_summary.p, 0.0106564; atol = 1e-6) &&
       isapprox(cross_summary.phi, 0.361158; atol = 1e-6) &&
       isapprox(cross_summary.risk_difference, 0.36; atol = 1e-12) &&
       isapprox(cross_summary.odds_ratio, 4.57143; atol = 1e-5)
    md"""✅ **正解!** χ²検定のp値は約0.0107、φは約0.361、リスク差は0.36、標本ORは約4.571です。

    p値は関連の大きさではありません。また、eventが稀ではないこの表でOR 4.571を「確率が4.571倍」と解釈できません。割合と分母を効果量に添えてください。"""
elseif cross_summary isa NamedTuple
    md"🤔 NamedTupleはできています。行=training/control、列=event/no eventの向きと、p値・φ・RD・ORの式をもう一度確認してください。"
else
    md"🤔 4つの名前付き要素を `(p = ..., phi = ..., risk_difference = ..., odds_ratio = ...)` の形にまとめましょう。"
end

# ╔═╡ da7aca39-0000-11f1-9a01-000000000039
md"""
## 課題3B: Simpsonの反転を層別表で発見する（「尺度に応じた関連指標」）

行=A／B、列=success／failureの2×2表を、easy層とdifficult層に分けました。2表を足した周辺表と各層の標本オッズ比をNamedTuple `simpson_summary` に入れましょう。

周辺ORと層別ORの向きが逆になります。どの表でもA対B、success対failureという向きを変えないことが重要です。
"""

# ╔═╡ da7aca40-0000-11f1-9a01-000000000040
begin
    simpson_easy = [81 6; 234 36]
    simpson_difficult = [192 71; 55 25]
    simpson_marginal = simpson_easy + simpson_difficult
    simpson_or(table) =
        (table[1, 1] * table[2, 2]) /
        (table[1, 2] * table[2, 1])
end

# ╔═╡ da7aca41-0000-11f1-9a01-000000000041
simpson_summary = missing # TODO: (marginal_or = ..., easy_or = ..., difficult_or = ...)

# ╔═╡ da7aca42-0000-11f1-9a01-000000000042
if simpson_summary === missing
    md"⏳ `simpson_or` を周辺表・easy表・difficult表へそれぞれ適用し、3要素のNamedTupleにしましょう。"
elseif simpson_summary isa NamedTuple &&
       hasproperty(simpson_summary, :marginal_or) &&
       hasproperty(simpson_summary, :easy_or) &&
       hasproperty(simpson_summary, :difficult_or) &&
       all(k -> finite_number_nb4(getproperty(simpson_summary, k)), (:marginal_or, :easy_or, :difficult_or)) &&
       isapprox(simpson_summary.marginal_or, 0.748349; atol = 1e-6) &&
       isapprox(simpson_summary.easy_or, 2.076923; atol = 1e-6) &&
       isapprox(simpson_summary.difficult_or, 1.229193; atol = 1e-6)
    md"""✅ **正解!** 周辺ORは約0.748ですが、easy層は2.077、difficult層は1.229です。

    Aにはdifficult、Bにはeasyが多いため、層を潰すと構成差が治療差へ混ざります。ただし、層別後の値を因果効果と読むには、重症度が処置前変数で、未測定交絡・positivity・選択などへの追加仮定が必要です。"""
elseif simpson_summary isa NamedTuple
    md"🤔 NamedTupleはできています。周辺表は2つの行列の和です。3表すべてで行=A/B、列=success/failureを保ってください。"
else
    md"🤔 `(marginal_or = ..., easy_or = ..., difficult_or = ...)` の形にまとめましょう。"
end

# ╔═╡ da7aca10-0000-11f1-9a01-000000000010
md"""
## 課題4: 2群で t² = F を確かめる（「t検定・ANOVA・回帰を一つのモデルで見る」）

別々の参加者からなる2群を0/1回帰へ入れました。等分散t検定のt値と、回帰の群係数から求めたF値をNamedTuple `tf_relation` に入れ、`t^2 ≈ F` を確かめましょう。
"""

# ╔═╡ da7aca11-0000-11f1-9a01-000000000011
begin
    tf_rng = Xoshiro(2801)
    tf_control = rand(tf_rng, Normal(500, 50), 30)
    tf_treatment = rand(tf_rng, Normal(525, 50), 30)
    tf_group = repeat([0, 1], inner = 30)
    tf_df = DataFrame(y = vcat(tf_control, tf_treatment), group = tf_group)
    tf_model = lm(@formula(y ~ group), tf_df)
    tf_test = EqualVarianceTTest(tf_treatment, tf_control)
end

# ╔═╡ da7aca12-0000-11f1-9a01-000000000012
tf_relation = missing # TODO: (t = tf_test.t, F = (coef(tf_model)[2] / stderror(tf_model)[2])^2)

# ╔═╡ da7aca13-0000-11f1-9a01-000000000013
if tf_relation === missing
    md"⏳ `(t = tf_test.t, F = (coef(tf_model)[2] / stderror(tf_model)[2])^2)` の形です。"
elseif tf_relation isa NamedTuple && hasproperty(tf_relation, :t) &&
       hasproperty(tf_relation, :F) &&
       finite_number_nb4(tf_relation.t) && finite_number_nb4(tf_relation.F) &&
       isapprox(tf_relation.t, 2.402; atol = 0.002) &&
       isapprox(tf_relation.F, 5.770; atol = 0.003) &&
       isapprox(tf_relation.t^2, tf_relation.F; atol = 1e-10)
    md"""✅ **正解!** tは約2.402、Fは約5.770で、t²とFが一致しました。

    これは2群・1自由度・同じ等分散誤差モデルという条件付きの同値性です。Welch検定や対応あり検定へ条件を変えたときの一般則ではありません。"""
elseif tf_relation isa NamedTuple
    md"🤔 NamedTupleはできています。tには `tf_test.t`、Fには回帰係数のt値の二乗を入れていますか?"
else
    md"🤔 tとFの2つの名前を持つNamedTupleにしましょう。"
end

# ╔═╡ da7aca14-0000-11f1-9a01-000000000014
md"""
## 課題5: 参照水準を明示する（「重回帰・ANCOVA・モデル比較」）

control・training・combinedの3群とpretest共変量を持つデータを作りました。`DummyCoding` の `base` を `"training"`、`levels` を3群の順序に指定して、ANCOVAモデル `training_model` を作りましょう。

参照水準をcontrolからtrainingへ替えると係数の意味は変わりますが、予測値は変わらないことも判定セルで確認します。同じ観測同士を比べるため、この課題では`ancova_df`の行順と観測値を変えずに使ってください。
"""

# ╔═╡ da7aca15-0000-11f1-9a01-000000000015
begin
    ancova_rng = Xoshiro(2901)
    ancova_n = 40
    ancova_group = categorical(repeat(
        ["control", "training", "combined"], inner = ancova_n))
    levels!(ancova_group, ["control", "training", "combined"])
    ancova_pre = vcat(rand(ancova_rng, Normal(48, 8), ancova_n),
                      rand(ancova_rng, Normal(52, 8), ancova_n),
                      rand(ancova_rng, Normal(55, 8), ancova_n))
    ancova_effect = Dict("control" => 0.0, "training" => 6.0,
                         "combined" => 12.0)
    ancova_post = 20 .+ 0.65 .* ancova_pre .+
        [ancova_effect[string(g)] for g in ancova_group] .+
        rand(ancova_rng, Normal(0, 6), length(ancova_group))
    ancova_df = DataFrame(group = ancova_group, pretest = ancova_pre,
                          posttest = ancova_post)
    ancova_df.pre_c = ancova_df.pretest .- mean(ancova_df.pretest)
    control_model = lm(@formula(posttest ~ pre_c + group), ancova_df;
        contrasts = Dict(:group => DummyCoding(
            base = "control",
            levels = ["control", "training", "combined"])))
end

# ╔═╡ da7aca16-0000-11f1-9a01-000000000016
training_model = missing # TODO: lm(...; contrasts = Dict(:group => DummyCoding(base = "training", levels = [...])))

# ╔═╡ da7aca17-0000-11f1-9a01-000000000017
if training_model === missing
    md"⏳ `lm(@formula(posttest ~ pre_c + group), ancova_df; contrasts = Dict(:group => DummyCoding(base = \"training\", levels = [\"control\", \"training\", \"combined\"])))` の形です。"
elseif training_model isa StatsModels.TableRegressionModel{<:LinearModel} &&
       coefnames(training_model) == ["(Intercept)", "pre_c", "group: control", "group: combined"] &&
       modelmatrix(training_model) == hcat(ones(nrow(ancova_df)), ancova_df.pre_c,
           ancova_df.group .== "control", ancova_df.group .== "combined") &&
       response(training_model) == ancova_df.posttest && finite_vector_nb4(coef(training_model), 4) &&
       isapprox(coef(training_model)[3], -9.456; atol = 0.002) &&
       isapprox(coef(training_model)[4], 4.629; atol = 0.002) &&
       maximum(abs.(predict(control_model) .- predict(training_model))) < 1e-10
    md"""✅ **正解!** training基準ではcontrol−trainingが約−9.456、combined−trainingが約4.629です。

    control基準モデルとの予測差は浮動小数点誤差だけでした。参照水準は係数が直接答える比較を変えますが、同じモデル空間の予測面は変えません。"""
elseif training_model isa RegressionModel
    md"🤔 `lm(...)`で作ったモデルですか? trainingをbaseにし、levelsの順序と、`ancova_df`の行順・観測値も確認しましょう。"
else
    md"🤔 `lm(...)` の結果をそのまま `training_model` に入れましょう。"
end

# ╔═╡ da7aca27-0000-11f1-9a01-000000000027
md"""
## 課題6: 補助回帰からVIFを作る（「回帰診断とVIF」）

x1とx2が強く関連し、x3は独立に近いデータです。x1をx2とx3で説明する補助回帰 `vif_aux` を用意しました。

補助回帰のR²を使い、`VIF = 1 / (1 - R²)` を計算して `vif_value` に入れましょう。
"""

# ╔═╡ da7aca28-0000-11f1-9a01-000000000028
begin
    vif_rng = Xoshiro(3004)
    vif_x1 = randn(vif_rng, 240)
    vif_x2 = 0.98 .* vif_x1 .+ 0.2 .* randn(vif_rng, 240)
    vif_x3 = randn(vif_rng, 240)
    vif_df = DataFrame(x1 = vif_x1, x2 = vif_x2, x3 = vif_x3)
    vif_aux = lm(@formula(x1 ~ x2 + x3), vif_df)
end

# ╔═╡ da7aca29-0000-11f1-9a01-000000000029
vif_value = missing # TODO: 1 / (1 - r2(vif_aux))

# ╔═╡ da7aca30-0000-11f1-9a01-000000000030
if vif_value === missing
    md"⏳ `1 / (1 - r2(vif_aux))` です。"
elseif finite_number_nb4(vif_value) && isapprox(vif_value, 23.2; atol = 0.1)
    md"""✅ **正解!** x1のVIFは約$(round(vif_value, digits = 1))です。

    これはx1固有の変化が少なく、x1の個別係数の分散が直交時の約23倍になるという診断です。モデル全体が誤り、x1を必ず削除、因果バイアスがある、という意味ではありません。"""
elseif vif_value isa Real
    md"🤔 数値は計算できています。補助回帰 `vif_aux` のR²を `1 / (1 - R²)` へ入れていますか?"
else
    md"🤔 `r2(vif_aux)` から1つの数を計算しましょう。"
end

# ╔═╡ da7aca31-0000-11f1-9a01-000000000031
md"""
## 課題6A: 非正規だから非線形、ではない（「回帰診断とVIF」）

平均は直線ですが、誤差が裾の重いt分布に従うデータを用意しました。直線モデル `diagnostic_linear` と二次項を加えた `diagnostic_quadratic` を比べます。

残差のShapiro–Wilk検定のp値と、二次項追加によるR²増分をNamedTuple `diagnostic_signals` に入れましょう。
"""

# ╔═╡ da7aca32-0000-11f1-9a01-000000000032
begin
    diagnostic_rng = Xoshiro(3030)
    diagnostic_n = 240
    diagnostic_x = collect(range(-2, 2; length = diagnostic_n))
    diagnostic_df = DataFrame(
        x = diagnostic_x,
        x2 = diagnostic_x .^ 2,
        y = 1 .+ 2 .* diagnostic_x .+
            rand(diagnostic_rng, TDist(3), diagnostic_n) ./ sqrt(3),
    )
    diagnostic_linear = lm(@formula(y ~ x), diagnostic_df)
    diagnostic_quadratic = lm(@formula(y ~ x + x2), diagnostic_df)
end

# ╔═╡ da7aca33-0000-11f1-9a01-000000000033
diagnostic_signals = missing # TODO: (normality_p = ..., quadratic_r2_gain = ...)

# ╔═╡ da7aca34-0000-11f1-9a01-000000000034
if diagnostic_signals === missing
    md"⏳ `normality_p` には `pvalue(ShapiroWilkTest(residuals(diagnostic_linear)))`、`quadratic_r2_gain` には2モデルのR²の差を入れます。"
elseif diagnostic_signals isa NamedTuple &&
       hasproperty(diagnostic_signals, :normality_p) &&
       hasproperty(diagnostic_signals, :quadratic_r2_gain) &&
       finite_number_nb4(diagnostic_signals.normality_p) &&
       finite_number_nb4(diagnostic_signals.quadratic_r2_gain) &&
       0 <= diagnostic_signals.normality_p < 1e-12 &&
       isapprox(diagnostic_signals.quadratic_r2_gain, 0.000185; atol = 1e-6)
    md"""✅ **正解!** 正規性p値は約$(round(diagnostic_signals.normality_p; sigdigits = 3))ですが、二次項によるR²増分は$(round(diagnostic_signals.quadratic_r2_gain; digits = 6))だけです。

    残差は正規分布から明確に逸脱していますが、平均を曲線にしてもほとんど改善しません。非正規性、平均の非線形性、分散不均一を別々に診断する必要があります。"""
elseif diagnostic_signals isa NamedTuple
    md"🤔 NamedTupleはできています。p値は直線モデルの残差、R²増分は `r2(diagnostic_quadratic) - r2(diagnostic_linear)` から計算してください。"
else
    md"🤔 2つの値を `(normality_p = ..., quadratic_r2_gain = ...)` の形にまとめましょう。"
end

# ╔═╡ da7aca43-0000-11f1-9a01-000000000043
md"""
## 課題6B: 条件数を中心化・標準化の前後で比べる（「回帰診断とVIF」）

100万付近の値しか取らないtimestampと切片から設計行列を作りました。生の列、平均との差、z得点の3つについて `cond` を計算し、NamedTuple `condition_summary` に入れましょう。

この例の説明変数は1本だけなのでVIFは1です。条件数が大きい理由が、他の説明変数との重複ではなく単位と原点にあることを確認します。
"""

# ╔═╡ da7aca44-0000-11f1-9a01-000000000044
begin
    condition_n = 200
    condition_timestamp = collect(range(
        1_000_000.0, 1_000_001.0; length = condition_n))
    condition_centered = condition_timestamp .- mean(condition_timestamp)
    condition_standardized = condition_centered ./ std(condition_centered)
    condition_X_raw = hcat(ones(condition_n), condition_timestamp)
    condition_X_centered = hcat(ones(condition_n), condition_centered)
    condition_X_standardized = hcat(ones(condition_n), condition_standardized)
end

# ╔═╡ da7aca45-0000-11f1-9a01-000000000045
condition_summary = missing # TODO: (raw = cond(...), centered = cond(...), standardized = cond(...))

# ╔═╡ da7aca46-0000-11f1-9a01-000000000046
if condition_summary === missing
    md"⏳ `cond(condition_X_raw)`、`cond(condition_X_centered)`、`cond(condition_X_standardized)` を3要素のNamedTupleへ入れます。"
elseif condition_summary isa NamedTuple &&
       hasproperty(condition_summary, :raw) &&
       hasproperty(condition_summary, :centered) &&
       hasproperty(condition_summary, :standardized) &&
       all(k -> finite_number_nb4(getproperty(condition_summary, k)), (:raw, :centered, :standardized)) &&
       isapprox(condition_summary.raw, 3.446827639575834e12; rtol = 1e-10) &&
       isapprox(condition_summary.centered, 3.4468241926162726; rtol = 1e-10) &&
       isapprox(condition_summary.standardized, 1.0025094142341706; rtol = 1e-10)
    md"""✅ **正解!** 条件数は生の行列で約3.45×10¹²、中心化後3.447、標準化後1.003です。

    同じモデル空間でも座標系で条件数は大きく変わります。条件数を報告するときは、切片の有無と中心化・標準化を明記し、VIFと同じ閾値で変数を自動削除しないでください。"""
elseif condition_summary isa NamedTuple
    md"🤔 NamedTupleはできています。各値に `cond` を使い、生・中心化・標準化の行列を取り違えていないか確認してください。"
else
    md"🤔 `(raw = ..., centered = ..., standardized = ...)` の形にまとめましょう。"
end

# ╔═╡ da7aca47-0000-11f1-9a01-000000000047
md"""
## 課題6C: 完全ランク落ちとリッジを分ける（「回帰診断とVIF」）

`rank_x3 = rank_x1 + rank_x2`なので、切片を含む `rank_X` の4列は独立ではありません。`rank_null_direction` を係数へ足しても予測が変わらないことを確認し、切片を罰しないλ=1のリッジ解を計算します。

NamedTuple `ridge_summary` に、行列rank、2つの係数解の最大予測差、リッジ係数を入れましょう。
"""

# ╔═╡ da7aca48-0000-11f1-9a01-000000000048
begin
    rank_n = 60
    rank_x1 = collect(range(-1, 1; length = rank_n))
    rank_x2 = sin.(range(0, 2pi; length = rank_n))
    rank_x3 = rank_x1 .+ rank_x2
    rank_X = hcat(ones(rank_n), rank_x1, rank_x2, rank_x3)
    rank_y = 2 .+ 3 .* rank_x1 .- rank_x2 .+
        0.05 .* cos.(range(0, 4pi; length = rank_n))
    rank_beta = rank_X \ rank_y
    rank_null_direction = [0.0, -1, -1, 1]
    rank_alternative_beta = rank_beta .+ 10 .* rank_null_direction
    rank_penalty = Diagonal([0.0, 1, 1, 1])
end

# ╔═╡ da7aca49-0000-11f1-9a01-000000000049
ridge_summary = missing # TODO: (matrix_rank = ..., prediction_gap = ..., ridge_beta = ...)

# ╔═╡ da7aca50-0000-11f1-9a01-000000000050
if ridge_summary === missing
    md"⏳ `rank(rank_X)`、2つの予測の最大絶対差、`(rank_X' * rank_X + rank_penalty) \\ (rank_X' * rank_y)` をNamedTupleへ入れます。"
elseif ridge_summary isa NamedTuple &&
       hasproperty(ridge_summary, :matrix_rank) &&
       hasproperty(ridge_summary, :prediction_gap) &&
       hasproperty(ridge_summary, :ridge_beta) &&
       ridge_summary.matrix_rank isa Integer && !(ridge_summary.matrix_rank isa Bool) &&
       ridge_summary.matrix_rank == 3 && finite_number_nb4(ridge_summary.prediction_gap) &&
       0 <= ridge_summary.prediction_gap < 2e-14 &&
       finite_vector_nb4(ridge_summary.ridge_beta, 4) &&
       isapprox(ridge_summary.ridge_beta,
                [2.000833, 2.251992, -1.642080, 0.609912]; atol = 5e-7)
    md"""✅ **正解!** 4列でもrankは3、係数を大きく動かした2解の予測差は約$(round(ridge_summary.prediction_gap; sigdigits = 3))です。

    λ=1のリッジ係数は$(round.(ridge_summary.ridge_beta; digits = 3))です。罰則によって一意の予測則を選べても、x1・x2・x3の個別効果をデータから識別できるようになったわけではありません。"""
elseif ridge_summary isa NamedTuple
    md"🤔 NamedTupleはできています。rank、最大予測差、切片を罰しないλ=1のリッジ方程式を確認してください。"
else
    md"🤔 `(matrix_rank = ..., prediction_gap = ..., ridge_beta = ...)` の形にまとめましょう。"
end

# ╔═╡ da7aca51-0000-11f1-9a01-000000000051
md"""
## 課題6D: LassoとElastic Netの1座標更新（「回帰診断とVIF」）

標準化済みで列の平均二乗を1とした座標降下法を考えます。scoreを `s` とすると、Lasso更新は `sign(s) × max(|s| − λ, 0)`、Elastic Net更新は閾値を `λα`、分母を `1 + λ(1−α)`にします。

5個のscoreについて両方を計算し、NamedTuple `penalty_updates`へ入れましょう。ちょうど0になる座標と、L2成分で縮み方が変わる座標を確認します。
"""

# ╔═╡ da7aca52-0000-11f1-9a01-000000000052
begin
    penalty_scores = [-0.8, -0.3, 0.0, 0.25, 0.9]
    penalty_lambda = 0.4
    penalty_alpha = 0.75
end

# ╔═╡ da7aca53-0000-11f1-9a01-000000000053
penalty_updates = missing # TODO: (lasso = ..., elastic_net = ...)

# ╔═╡ da7aca54-0000-11f1-9a01-000000000054
if penalty_updates === missing
    md"⏳ `sign.(penalty_scores)`、`max.(abs.(penalty_scores) .- threshold, 0.0)`を組み合わせます。Elastic Netではthresholdと分母の両方にαが関係します。"
elseif penalty_updates isa NamedTuple &&
       hasproperty(penalty_updates, :lasso) &&
       hasproperty(penalty_updates, :elastic_net) &&
       finite_vector_nb4(penalty_updates.lasso, 5) && finite_vector_nb4(penalty_updates.elastic_net, 5) &&
       isapprox(penalty_updates.lasso,
                [-0.4, 0.0, 0.0, 0.0, 0.5]; atol = 1e-12) &&
       isapprox(penalty_updates.elastic_net,
                [-0.45454545454545453, 0.0, 0.0, 0.0,
                 0.5454545454545454]; atol = 1e-12)
    md"""✅ **正解!** Lasso更新は$(round.(penalty_updates.lasso; digits = 3))、Elastic Net更新は$(round.(penalty_updates.elastic_net; digits = 3))です。

    Lassoでは|score|≤λの3座標が0になりました。これはこのλでの最適化更新であり、対応する母集団効果が0だという検定結果ではありません。"""
elseif penalty_updates isa NamedTuple
    md"🤔 NamedTupleはできています。Lassoの閾値はλ、Elastic Netの閾値はλα、分母は `1 + λ(1−α)`です。"
else
    md"🤔 `(lasso = ..., elastic_net = ...)` の形にまとめましょう。"
end

# ╔═╡ da7aca18-0000-11f1-9a01-000000000018
md"""
## 課題7: 二項ロジットGLMから予測確率へ戻る（「ロジスティック回帰」）

「ロジスティック回帰」と同じ仕組み(切片 −0.4・傾き 1.1)で作ったBernoulli個票 `df_l` を用意しました。`glm` で固定効果だけのロジスティックGLMを当てはめ、`m7` に入れましょう。ランダム効果を含むGLMMではありません。判定セルでは、logit係数だけでなくstudy = −1, 0, 1での予測確率へ戻します。

この課題では、用意した表を同じ行順で使い、offsetや非単位の重みは指定しません。モデルの種類・列・観測値を確認してから予測します。
"""

# ╔═╡ da7aca19-0000-11f1-9a01-000000000019
df_l = let
    rng = Xoshiro(3101)
    study = randn(rng, 800)
    p = 1 ./ (1 .+ exp.(-(-0.4 .+ 1.1 .* study)))
    DataFrame(study = study, correct = rand(rng, 800) .< p)
end

# ╔═╡ da7aca20-0000-11f1-9a01-000000000020
m7 = missing # TODO: glm に モデル式・df_l・Binomial()・LogitLink() を渡す

# ╔═╡ da7aca21-0000-11f1-9a01-000000000021
if m7 === missing
    md"⏳ `glm(@formula(correct ~ study), df_l, Binomial(), LogitLink())` です。"
elseif valid_logistic_nb4(m7, df_l)
    let
        probability = predict(m7, DataFrame(study = [-1.0, 0.0, 1.0]))
        md"""✅ **正解!** 傾きは $(round(coef(m7)[2], digits = 3))(真値1.1)、オッズ比は $(round(exp(coef(m7)[2]), digits = 3))です。

        study = −1, 0, 1での予測確率は $(round.(probability, digits = 3))。一定なのはオッズ比で、確率差は出発点によって変わります。"""
    end
elseif m7 isa RegressionModel
    md"🤔 式は `correct ~ study`、データは同じ行順の `df_l`、分布は `Binomial()`、リンクは `LogitLink()` ですか? offsetや非単位の重みも外してください。"
else
    md"🤔 `glm(...)` の結果をそのまま `m7` に入れましょう。"
end

# ╔═╡ da7aca55-0000-11f1-9a01-000000000055
md"""
## 課題7A: 確率から意思決定へ進む前にコストを明示する

独立な1000人の意思決定標本を作り、`m7`の予測確率を得ました。偽陰性コストを5、偽陽性コストを1とします。確率が較正され二択だけなら、理論閾値は `C_FP / (C_FP + C_FN)`です。

課題7のモデルが未回答・不正な間は、予測確率と損失を`missing`にします。欠測を「全員陰性」として数えることはしません。モデルを作る式自体のエラーは、そのセルに表示されます。

NamedTuple `decision_summary` に理論閾値、その閾値での1人あたり損失、慣習的な0.5閾値での損失を入れましょう。
"""

# ╔═╡ da7aca56-0000-11f1-9a01-000000000056
begin
    decision_df = let
        rng = Xoshiro(3106)
        study = randn(rng, 1000)
        probability = 1 ./ (1 .+ exp.(-(-0.4 .+ 1.1 .* study)))
        DataFrame(
            study = study,
            correct = rand(rng, 1000) .< probability,
        )
    end
    decision_probability = valid_logistic_nb4(m7, df_l) ? predict(m7, decision_df) : missing
    false_negative_cost = 5.0
    false_positive_cost = 1.0
    function decision_cost(threshold)
        finite_number_nb4(threshold) && 0 <= threshold <= 1 ||
            throw(ArgumentError("thresholdは0以上1以下の有限な実数です"))
        decision_probability === missing && return missing
        positive = decision_probability .>= threshold
        false_negative = count(.!positive .& decision_df.correct)
        false_positive = count(positive .& .!decision_df.correct)
        return (false_negative_cost * false_negative +
                false_positive_cost * false_positive) /
               nrow(decision_df)
    end
end

# ╔═╡ da7aca57-0000-11f1-9a01-000000000057
decision_summary = missing # TODO: (theoretical_threshold = ..., theoretical_cost = ..., half_cost = ...)

# ╔═╡ da7aca58-0000-11f1-9a01-000000000058
if decision_summary === missing
    md"⏳ 理論閾値は `false_positive_cost / (false_positive_cost + false_negative_cost)`。理論閾値と `decision_cost(0.5)` の損失を比較します。"
elseif decision_probability === missing
    m7 === missing ? md"⏳ 先に課題7のモデルを作りましょう。" :
        md"🤔 課題7のモデルを確認してから、予測確率と損失を計算してください。"
elseif decision_summary isa NamedTuple &&
       hasproperty(decision_summary, :theoretical_threshold) &&
       hasproperty(decision_summary, :theoretical_cost) &&
       hasproperty(decision_summary, :half_cost) &&
       all(k -> finite_number_nb4(getproperty(decision_summary, k)),
           (:theoretical_threshold, :theoretical_cost, :half_cost)) &&
       isapprox(decision_summary.theoretical_threshold, 1 / 6; atol = 1e-12) &&
       isapprox(decision_summary.theoretical_cost, decision_cost(1 / 6); atol = 1e-12) &&
       isapprox(decision_summary.half_cost, decision_cost(0.5); atol = 1e-12)
    md"""✅ **正解!** コスト比からの理論閾値は$(round(decision_summary.theoretical_threshold; digits = 3))、損失は$(round(decision_summary.theoretical_cost; digits = 3))です。0.5閾値の損失$(round(decision_summary.half_cost; digits = 3))より小さくなりました。

    ただし、この結果だけで実運用閾値は決まりません。確率較正、コスト比、介入の利益と害、資源制約、母集団移動を外部データで確認します。閾値をこの標本で調整したなら、別の未使用標本で全手順を再評価します。"""
elseif decision_summary isa NamedTuple
    md"🤔 NamedTupleはできています。閾値式の分子は偽陽性コストです。理論閾値と0.5の両方を `decision_cost` へ渡してください。"
else
    md"🤔 `(theoretical_threshold = ..., theoretical_cost = ..., half_cost = ...)` の形にまとめましょう。"
end

# ╔═╡ da7aca22-0000-11f1-9a01-000000000022
md"""
## 自由課題

1. 課題1のヒストグラムに `vline!([0.3])` で真の値の縦線を足す
2. 課題3の0/1符号を反転し、点双列相関とφ係数の符号だけが反転することを確かめる
3. 課題4で平均差、95% CI、Cohenのd、R²を計算し、同じ結果の異なる要約を比べる
4. 課題5でbaseをcombinedへ替え、係数名・符号は変わるが予測値は変わらないことを確かめる
5. 課題6でx2を独立な乱数へ替え、VIFが1付近へ下がることを確かめる
6. 課題6Aの誤差を正規分布へ替え、正規性p値と二次項のR²増分が標本ごとに揺れることを確かめる
7. 課題6Bのtimestampへ小さな摂動を加え、生の切片と予測値のどちらが大きく動くか比べる
8. 課題6Cでλを0.1、10へ替え、訓練MSEと係数ノルムのトレードオフを確かめる
9. 課題6Dでαを1と0へ替え、Lassoとリッジの座標更新へ戻ることを確かめる
10. `predict(m7, DataFrame(study = collect(-2.0:2.0)))` で予測確率を出し、隣り合う確率差が一定でないことを確かめる
11. `predict(m7, DataFrame(study = [-1.0, 0.0, 1.0]); interval = :confidence)` で平均成功確率の95% CIを出す
12. 課題7Aで偽陰性・偽陽性コストを入れ替え、理論閾値と行動人数がどう変わるか確かめる

---

次は **STEP 5 / 測定・依存構造・研究計画編**。within／betweenデザインと混合効果モデルで、参加者・項目・条件効果の個人差を「生成 → 推定 → 復元」します。
"""

# ╔═╡ 00000000-0000-0000-0000-000000000001
PLUTO_PROJECT_TOML_CONTENTS = """
[deps]
CategoricalArrays = "324d7699-5711-5eae-9e2f-1d82baa6b597"
DataFrames = "a93c6f00-e57d-5684-b7b6-d8193f3e46c0"
Distributions = "31c24e10-a181-5473-b8eb-7969acd0382f"
GLM = "38e38edf-8417-5370-95a0-9cbb8c7f171a"
HypothesisTests = "09f84164-cd44-5f33-b23f-e6b0d136a0d5"
Random = "9a3f8284-a2c9-5f02-9a11-845980a1fd5c"
Statistics = "10745b16-79ce-11e8-11f9-7d13ad32a3b2"
StatsPlots = "f3b207a7-027a-5e70-b257-86293d7955fd"
StatsBase = "2913bbd2-ae8a-5f71-8c99-4fb6c76f3a91"
StatsModels = "3eaba693-59b7-5ba5-a881-562e759f1c8d"

[compat]
CategoricalArrays = "~1.1.1"
DataFrames = "~1.8.2"
Distributions = "~0.25.130"
GLM = "~1.9.5"
HypothesisTests = "~0.11.8"
StatsPlots = "~0.15.8"
StatsBase = "~0.34.12"
StatsModels = "~0.7.10"
"""

# ╔═╡ 00000000-0000-0000-0000-000000000002
PLUTO_MANIFEST_TOML_CONTENTS = """
# This file is machine-generated - editing it directly is not advised

julia_version = "1.12.5"
manifest_format = "2.0"
project_hash = "24cf02ee185ac487ab009cb8d866962681310d74"

[[deps.AbstractFFTs]]
deps = ["LinearAlgebra"]
git-tree-sha1 = "d92ad398961a3ed262d8bf04a1a2b8340f915fef"
uuid = "621f4979-c628-5d54-868e-fcf4e3e8185c"
version = "1.5.0"
weakdeps = ["ChainRulesCore", "Test"]

    [deps.AbstractFFTs.extensions]
    AbstractFFTsChainRulesCoreExt = "ChainRulesCore"
    AbstractFFTsTestExt = "Test"

[[deps.AbstractTrees]]
git-tree-sha1 = "2d9c9a55f9c93e8887ad391fbae72f8ef55e1177"
uuid = "1520ce14-60c1-5f80-bbc7-55ef81b5835c"
version = "0.4.5"

[[deps.Accessors]]
deps = ["CompositionsBase", "ConstructionBase", "Dates", "InverseFunctions", "MacroTools"]
git-tree-sha1 = "7063ad1083578215c7c4bf410368150abe8d5524"
uuid = "7d9f7c33-5ae7-4f3b-8dc6-eff91059b697"
version = "0.1.45"

    [deps.Accessors.extensions]
    AxisKeysExt = "AxisKeys"
    IntervalSetsExt = "IntervalSets"
    LinearAlgebraExt = "LinearAlgebra"
    StaticArraysExt = "StaticArrays"
    StructArraysExt = "StructArrays"
    TestExt = "Test"
    UnitfulExt = "Unitful"

    [deps.Accessors.weakdeps]
    AxisKeys = "94b1ba4f-4ee9-5380-92f1-94cde586c3c5"
    IntervalSets = "8197267c-284f-5f27-9208-e0e47529a953"
    LinearAlgebra = "37e2e46d-f89d-539d-b4ee-838fcccc9c8e"
    StaticArrays = "90137ffa-7385-5640-81b9-e52037218182"
    StructArrays = "09ab397b-f2b6-538f-b94a-2f83cf4a842a"
    Test = "8dfed614-e22c-5e08-85e1-65c5234f0b40"
    Unitful = "1986cc42-f94f-5a68-af5c-568840ba703d"

[[deps.Adapt]]
deps = ["LinearAlgebra"]
git-tree-sha1 = "daa72978cd7a624246e894a4f4f067706d4e17e2"
uuid = "79e6a3ab-5dfb-504d-930d-738a2a938a0e"
version = "4.7.0"
weakdeps = ["SparseArrays", "StaticArrays"]

    [deps.Adapt.extensions]
    AdaptSparseArraysExt = "SparseArrays"
    AdaptStaticArraysExt = "StaticArrays"

[[deps.AliasTables]]
deps = ["PtrArrays", "Random"]
git-tree-sha1 = "9876e1e164b144ca45e9e3198d0b689cadfed9ff"
uuid = "66dad0bd-aa9a-41b7-9441-69ab47430ed8"
version = "1.1.3"

[[deps.ArgTools]]
uuid = "0dad84c5-d112-42e6-8d28-ef12dabb789f"
version = "1.1.2"

[[deps.Arpack]]
deps = ["Arpack_jll", "Libdl", "LinearAlgebra", "Logging"]
git-tree-sha1 = "9b9b347613394885fd1c8c7729bfc60528faa436"
uuid = "7d9fca2a-8960-54d3-9f78-7d1dccf2cb97"
version = "0.5.4"

[[deps.Arpack_jll]]
deps = ["Artifacts", "CompilerSupportLibraries_jll", "JLLWrappers", "Libdl", "libblastrampoline_jll"]
git-tree-sha1 = "7f54761502ff149a9d492e4acefe9805898e29b3"
uuid = "68821587-b530-5797-8361-c406ea357684"
version = "3.5.2+0"

[[deps.Artifacts]]
uuid = "56f22d72-fd6d-98f1-02f0-08ddc0907c33"
version = "1.11.0"

[[deps.AxisAlgorithms]]
deps = ["LinearAlgebra", "Random", "SparseArrays", "WoodburyMatrices"]
git-tree-sha1 = "01b8ccb13d68535d73d2b0c23e39bd23155fb712"
uuid = "13072b0f-2c55-5437-9ae7-d433b7a33950"
version = "1.1.0"

[[deps.Base64]]
uuid = "2a0f44e3-6c83-55bd-87e4-b1978d98bd5f"
version = "1.11.0"

[[deps.BitFlags]]
git-tree-sha1 = "bbe1079eecf9c9fbb52765193ad2bae27ae09bc8"
uuid = "d1d4a3ce-64b1-5f1a-9ba4-7e7e69966f35"
version = "0.1.10"

[[deps.Bzip2_jll]]
deps = ["Artifacts", "JLLWrappers", "Libdl"]
git-tree-sha1 = "1b96ea4a01afe0ea4090c5c8039690672dd13f2e"
uuid = "6e34b625-4abd-537c-b88f-471c36dfa7a0"
version = "1.0.9+0"

[[deps.Cairo_jll]]
deps = ["Artifacts", "Bzip2_jll", "CompilerSupportLibraries_jll", "Fontconfig_jll", "FreeType2_jll", "Glib_jll", "JLLWrappers", "Libdl", "Pixman_jll", "Xorg_libXext_jll", "Xorg_libXrender_jll", "Zlib_jll", "libpng_jll"]
git-tree-sha1 = "1fa950ebc3e37eccd51c6a8fe1f92f7d86263522"
uuid = "83423d85-b0ee-5818-9007-b63ccbeb887a"
version = "1.18.7+0"

[[deps.ChainRulesCore]]
deps = ["Compat", "LinearAlgebra"]
git-tree-sha1 = "12177ad6b3cad7fd50c8b3825ce24a99ad61c18f"
uuid = "d360d2e6-b24c-11e9-a2a3-2a2ae2dbcce4"
version = "1.26.1"
weakdeps = ["SparseArrays"]

    [deps.ChainRulesCore.extensions]
    ChainRulesCoreSparseArraysExt = "SparseArrays"

[[deps.Clustering]]
deps = ["Distances", "LinearAlgebra", "NearestNeighbors", "Printf", "Random", "SparseArrays", "Statistics", "StatsBase"]
git-tree-sha1 = "3e22db924e2945282e70c33b75d4dde8bfa44c94"
uuid = "aaaa29a8-35af-508c-8bc3-b662a17a0fe5"
version = "0.15.8"

[[deps.CodecZlib]]
deps = ["TranscodingStreams", "Zlib_jll"]
git-tree-sha1 = "962834c22b66e32aa10f7611c08c8ca4e20749a9"
uuid = "944b1d66-785c-5afd-91f1-9de20f533193"
version = "0.7.8"

[[deps.ColorSchemes]]
deps = ["ColorTypes", "ColorVectorSpace", "Colors", "FixedPointNumbers", "PrecompileTools", "Random"]
git-tree-sha1 = "b0fd3f56fa442f81e0a47815c92245acfaaa4e34"
uuid = "35d6a980-a343-548e-a6ea-1d62b119f2f4"
version = "3.31.0"

[[deps.ColorTypes]]
deps = ["FixedPointNumbers", "Random"]
git-tree-sha1 = "67e11ee83a43eb71ddc950302c53bf33f0690dfe"
uuid = "3da002f7-5984-5a60-b8a6-cbb66c0b333f"
version = "0.12.1"
weakdeps = ["StyledStrings"]

    [deps.ColorTypes.extensions]
    StyledStringsExt = "StyledStrings"

[[deps.ColorVectorSpace]]
deps = ["ColorTypes", "FixedPointNumbers", "LinearAlgebra", "Requires", "Statistics", "TensorCore"]
git-tree-sha1 = "8b3b6f87ce8f65a2b4f857528fd8d70086cd72b1"
uuid = "c3611d14-8923-5661-9e6a-0046d554d3a4"
version = "0.11.0"
weakdeps = ["SpecialFunctions"]

    [deps.ColorVectorSpace.extensions]
    SpecialFunctionsExt = "SpecialFunctions"

[[deps.Colors]]
deps = ["ColorTypes", "FixedPointNumbers", "Reexport"]
git-tree-sha1 = "37ea44092930b1811e666c3bc38065d7d87fcc74"
uuid = "5ae59095-9a9b-59fe-a467-6f913c188581"
version = "0.13.1"

[[deps.CommonSolve]]
git-tree-sha1 = "f54afab101687a7049833d07636418a83e9a250b"
uuid = "38540f10-b2f7-11e9-35d8-d573e4eb0ff2"
version = "0.2.12"

[[deps.Compat]]
deps = ["TOML", "UUIDs"]
git-tree-sha1 = "9d8a54ce4b17aa5bdce0ea5c34bc5e7c340d16ad"
uuid = "34da2185-b29b-5c13-b0c7-acf172513d20"
version = "4.18.1"
weakdeps = ["Dates", "LinearAlgebra"]

    [deps.Compat.extensions]
    CompatLinearAlgebraExt = "LinearAlgebra"

[[deps.CompilerSupportLibraries_jll]]
deps = ["Artifacts", "Libdl"]
uuid = "e66e0078-7015-5450-92f7-15fbd957f2ae"
version = "1.3.0+1"

[[deps.CompositionsBase]]
git-tree-sha1 = "802bb88cd69dfd1509f6670416bd4434015693ad"
uuid = "a33af91c-f02d-484b-be07-31d278c5ca2b"
version = "0.1.2"
weakdeps = ["InverseFunctions"]

    [deps.CompositionsBase.extensions]
    CompositionsBaseInverseFunctionsExt = "InverseFunctions"

[[deps.ConcurrentUtilities]]
deps = ["Serialization", "Sockets"]
git-tree-sha1 = "21d088c496ea22914fe80906eb5bce65755e5ec8"
uuid = "f0e56b4a-5159-44fe-b623-3e5288b988bb"
version = "2.5.1"

[[deps.ConstructionBase]]
git-tree-sha1 = "b4b092499347b18a015186eae3042f72267106cb"
uuid = "187b0558-2788-49d3-abe0-74a17ed4e7c9"
version = "1.6.0"

    [deps.ConstructionBase.extensions]
    ConstructionBaseIntervalSetsExt = "IntervalSets"
    ConstructionBaseLinearAlgebraExt = "LinearAlgebra"
    ConstructionBaseStaticArraysExt = "StaticArrays"

    [deps.ConstructionBase.weakdeps]
    IntervalSets = "8197267c-284f-5f27-9208-e0e47529a953"
    LinearAlgebra = "37e2e46d-f89d-539d-b4ee-838fcccc9c8e"
    StaticArrays = "90137ffa-7385-5640-81b9-e52037218182"

[[deps.Contour]]
git-tree-sha1 = "439e35b0b36e2e5881738abc8857bd92ad6ff9a8"
uuid = "d38c429a-6771-53c6-b99e-75d170b6e991"
version = "0.6.3"

[[deps.Crayons]]
git-tree-sha1 = "54b76cbb40d9a0f5368c880725b2f141da77c94f"
uuid = "a8cc5b0e-0ffa-5ad4-8c14-923d3ee1735f"
version = "4.2.0"

[[deps.DataAPI]]
git-tree-sha1 = "abe83f3a2f1b857aac70ef8b269080af17764bbe"
uuid = "9a962f9c-6df0-11e9-0e5d-c546b8b5ee8a"
version = "1.16.0"

[[deps.DataFrames]]
deps = ["Compat", "DataAPI", "DataStructures", "Future", "InlineStrings", "InvertedIndices", "IteratorInterfaceExtensions", "LinearAlgebra", "Markdown", "Missings", "PooledArrays", "PrecompileTools", "PrettyTables", "Printf", "Random", "Reexport", "SentinelArrays", "SortingAlgorithms", "Statistics", "TableTraits", "Tables", "Unicode"]
git-tree-sha1 = "5fab31e2e01e70ad66e3e24c968c264d1cf166d6"
uuid = "a93c6f00-e57d-5684-b7b6-d8193f3e46c0"
version = "1.8.2"

[[deps.DataStructures]]
deps = ["OrderedCollections"]
git-tree-sha1 = "b0bc6d2cad1fed8b7fd59a1551a991cb3d2809e6"
uuid = "864edb3b-99cc-5e75-8d2d-829cb0a9cfe8"
version = "0.19.6"

[[deps.DataValueInterfaces]]
git-tree-sha1 = "bfc1187b79289637fa0ef6d4436ebdfe6905cbd6"
uuid = "e2d170a0-9d28-54be-80f0-106bbe20a464"
version = "1.0.0"

[[deps.Dates]]
deps = ["Printf"]
uuid = "ade2ca70-3891-5945-98fb-dc099432e06a"
version = "1.11.0"

[[deps.Dbus_jll]]
deps = ["Artifacts", "Expat_jll", "JLLWrappers", "Libdl"]
git-tree-sha1 = "473e9afc9cf30814eb67ffa5f2db7df82c3ad9fd"
uuid = "ee1fde0b-3d02-5ea6-8484-8dfef6360eab"
version = "1.16.2+0"

[[deps.DelimitedFiles]]
deps = ["Mmap"]
git-tree-sha1 = "9e2f36d3c96a820c678f2f1f1782582fcf685bae"
uuid = "8bb1440f-4735-579b-a4ab-409b98df4dab"
version = "1.9.1"

[[deps.Distances]]
deps = ["LinearAlgebra", "Statistics", "StatsAPI"]
git-tree-sha1 = "c7e3a542b999843086e2f29dac96a618c105be1d"
uuid = "b4f34e82-e78d-54a5-968a-f98e89d6e8f7"
version = "0.10.12"
weakdeps = ["ChainRulesCore", "SparseArrays"]

    [deps.Distances.extensions]
    DistancesChainRulesCoreExt = "ChainRulesCore"
    DistancesSparseArraysExt = "SparseArrays"

[[deps.Distributed]]
deps = ["Random", "Serialization", "Sockets"]
uuid = "8ba89e20-285c-5b6f-9357-94700520ee1b"
version = "1.11.0"

[[deps.Distributions]]
deps = ["AliasTables", "FillArrays", "LinearAlgebra", "PDMats", "Printf", "QuadGK", "Random", "Roots", "SpecialFunctions", "Statistics", "StatsAPI", "StatsBase", "StatsFuns"]
git-tree-sha1 = "d2facc77c08c1c2bfb1a77c148edd05b3db5410b"
uuid = "31c24e10-a181-5473-b8eb-7969acd0382f"
version = "0.25.130"

    [deps.Distributions.extensions]
    DistributionsChainRulesCoreExt = "ChainRulesCore"
    DistributionsDensityInterfaceExt = "DensityInterface"
    DistributionsSparseConnectivityTracerExt = "SparseConnectivityTracer"
    DistributionsTestExt = "Test"

    [deps.Distributions.weakdeps]
    ChainRulesCore = "d360d2e6-b24c-11e9-a2a3-2a2ae2dbcce4"
    DensityInterface = "b429d917-457f-4dbc-8f4c-0cc954292b1d"
    SparseConnectivityTracer = "9f842d2f-2579-4b1d-911e-f412cf18a3f5"
    Test = "8dfed614-e22c-5e08-85e1-65c5234f0b40"

[[deps.DocStringExtensions]]
git-tree-sha1 = "7442a5dfe1ebb773c29cc2962a8980f47221d76c"
uuid = "ffbed154-4ef7-542d-bbb7-c09d3a79fcae"
version = "0.9.5"

[[deps.Downloads]]
deps = ["ArgTools", "FileWatching", "LibCURL", "NetworkOptions"]
uuid = "f43a241f-c20a-4ad4-852c-f6b1247861c6"
version = "1.7.0"

[[deps.EpollShim_jll]]
deps = ["Artifacts", "JLLWrappers", "Libdl"]
git-tree-sha1 = "8a4be429317c42cfae6a7fc03c31bad1970c310d"
uuid = "2702e6a9-849d-5ed8-8c21-79e8b8f9ee43"
version = "0.0.20230411+1"

[[deps.ExceptionUnwrapping]]
deps = ["Test"]
git-tree-sha1 = "d36f682e590a83d63d1c7dbd287573764682d12a"
uuid = "460bff9d-24e4-43bc-9d9f-a8973cb893f4"
version = "0.1.11"

[[deps.Expat_jll]]
deps = ["Artifacts", "JLLWrappers", "Libdl"]
git-tree-sha1 = "e6c4a6407a949e79a9d3f249bf49e6987c80e01f"
uuid = "2e619515-83b5-522b-bb60-26c02a35a201"
version = "2.8.2+0"

[[deps.FFMPEG]]
deps = ["FFMPEG_jll"]
git-tree-sha1 = "95ecf07c2eea562b5adbd0696af6db62c0f52560"
uuid = "c87230d0-a227-11e9-1b43-d7ebe4e7570a"
version = "0.4.5"

[[deps.FFMPEG_jll]]
deps = ["Artifacts", "Bzip2_jll", "FreeType2_jll", "FriBidi_jll", "JLLWrappers", "LAME_jll", "Libdl", "Ogg_jll", "OpenSSL_jll", "Opus_jll", "PCRE2_jll", "Zlib_jll", "libaom_jll", "libass_jll", "libfdk_aac_jll", "libva_jll", "libvorbis_jll", "x264_jll", "x265_jll"]
git-tree-sha1 = "7a58e45171b63ed4782f2d36fdee8713a469e6e0"
uuid = "b22a6f82-2f65-5046-a5b2-351ab43fb4e5"
version = "8.1.2+0"

[[deps.FFTA]]
deps = ["AbstractFFTs", "DocStringExtensions", "LinearAlgebra", "MuladdMacro", "Primes", "Random", "Reexport"]
git-tree-sha1 = "65e55303b72f4a567a51b174dd2c47496efeb95a"
uuid = "b86e33f2-c0db-4aa1-a6e0-ab43e668529e"
version = "0.3.1"

[[deps.FileWatching]]
uuid = "7b1f6079-737a-58dc-b8bc-7a2ca5c1b5ee"
version = "1.11.0"

[[deps.FillArrays]]
deps = ["LinearAlgebra"]
git-tree-sha1 = "5bad39456d9f0166184fce2248783dd9862645c1"
uuid = "1a297f60-69ca-5386-bcde-b61e274b549b"
version = "1.17.0"
weakdeps = ["PDMats", "SparseArrays", "StaticArrays", "Statistics"]

    [deps.FillArrays.extensions]
    FillArraysPDMatsExt = "PDMats"
    FillArraysSparseArraysExt = "SparseArrays"
    FillArraysStaticArraysExt = "StaticArrays"
    FillArraysStatisticsExt = "Statistics"

[[deps.FixedPointNumbers]]
deps = ["Random", "Statistics"]
git-tree-sha1 = "59af96b98217c6ef4ae0dfe065ac7c20831d1a84"
uuid = "53c48c17-4a7d-5ca2-90c5-79b7896eea93"
version = "0.8.6"

[[deps.Fontconfig_jll]]
deps = ["Artifacts", "Bzip2_jll", "Expat_jll", "FreeType2_jll", "JLLWrappers", "Libdl", "Libuuid_jll", "Zlib_jll"]
git-tree-sha1 = "f85dac9a96a01087df6e3a749840015a0ca3817d"
uuid = "a3f928ae-7b40-5064-980b-68af3947d34b"
version = "2.17.1+0"

[[deps.Formatting]]
deps = ["Logging", "Printf"]
git-tree-sha1 = "fb409abab2caf118986fc597ba84b50cbaf00b87"
uuid = "59287772-0a20-5a39-b81b-1366585eb4c0"
version = "0.4.3"

[[deps.FreeType2_jll]]
deps = ["Artifacts", "Bzip2_jll", "JLLWrappers", "Libdl", "Zlib_jll"]
git-tree-sha1 = "70329abc09b886fd2c5d94ad2d9527639c421e3e"
uuid = "d7e528f0-a631-5988-bf34-fe36492bcfd7"
version = "2.14.3+1"

[[deps.FriBidi_jll]]
deps = ["Artifacts", "JLLWrappers", "Libdl"]
git-tree-sha1 = "7a214fdac5ed5f59a22c2d9a885a16da1c74bbc7"
uuid = "559328eb-81f9-559d-9380-de523a88c83c"
version = "1.0.17+0"

[[deps.Future]]
deps = ["Random"]
uuid = "9fa8497b-333b-5362-9e8d-4d0656e87820"
version = "1.11.0"

[[deps.GLFW_jll]]
deps = ["Artifacts", "JLLWrappers", "Libdl", "Libglvnd_jll", "Xorg_libXcursor_jll", "Xorg_libXi_jll", "Xorg_libXinerama_jll", "Xorg_libXrandr_jll", "libdecor_jll", "xkbcommon_jll"]
git-tree-sha1 = "9e0fb9e54594c47f278d75063980e43066e26e20"
uuid = "0656b61e-2033-5cc2-a64a-77c0f6c09b89"
version = "3.4.1+1"

[[deps.GLM]]
deps = ["Distributions", "LinearAlgebra", "LogExpFunctions", "Printf", "Reexport", "SparseArrays", "SpecialFunctions", "Statistics", "StatsAPI", "StatsBase", "StatsModels"]
git-tree-sha1 = "c963639ae5b9aab54f543bdc7504f42f59880bec"
uuid = "38e38edf-8417-5370-95a0-9cbb8c7f171a"
version = "1.9.5"

[[deps.GR]]
deps = ["Artifacts", "Base64", "DelimitedFiles", "Downloads", "GR_jll", "HTTP", "JSON", "Libdl", "LinearAlgebra", "Preferences", "Printf", "Qt6Wayland_jll", "Random", "Serialization", "Sockets", "TOML", "Tar", "Test", "p7zip_jll"]
git-tree-sha1 = "f954322d5de03ec630d177cda203dcd92b6be399"
uuid = "28b8d3ca-fb5f-59d9-8090-bfdbd6d07a71"
version = "0.73.26"

    [deps.GR.extensions]
    IJuliaExt = "IJulia"

    [deps.GR.weakdeps]
    IJulia = "7073ff75-c697-5162-941a-fcdaad2a7d2a"

[[deps.GR_jll]]
deps = ["Artifacts", "Bzip2_jll", "Cairo_jll", "FFMPEG_jll", "Fontconfig_jll", "FreeType2_jll", "GLFW_jll", "JLLWrappers", "JpegTurbo_jll", "Libdl", "Libtiff_jll", "Pixman_jll", "Qt6Base_jll", "Zlib_jll", "libpng_jll"]
git-tree-sha1 = "6fada551286ab6ea4ca1628cb2de9f166a2ec966"
uuid = "d2c73de3-f751-5644-a686-071e5b155ba9"
version = "0.73.26+0"

[[deps.Gamma]]
git-tree-sha1 = "86f86b6168a016ed88e4ae4e64577b98c3b59e8e"
uuid = "a0844989-3bd2-4988-8bea-c9407ab0941b"
version = "1.1.0"

[[deps.GettextRuntime_jll]]
deps = ["Artifacts", "CompilerSupportLibraries_jll", "JLLWrappers", "Libdl", "Libiconv_jll"]
git-tree-sha1 = "45288942190db7c5f760f59c04495064eedf9340"
uuid = "b0724c58-0f36-5564-988d-3bb0596ebc4a"
version = "0.22.4+0"

[[deps.Glib_jll]]
deps = ["Artifacts", "GettextRuntime_jll", "JLLWrappers", "Libdl", "Libffi_jll", "Libiconv_jll", "Libmount_jll", "PCRE2_jll", "Zlib_jll"]
git-tree-sha1 = "090526e65de8f69648ac156daae153de8b56df62"
uuid = "7746bdde-850d-59dc-9ae8-88ece973131d"
version = "2.88.3+0"

[[deps.Graphite2_jll]]
deps = ["Artifacts", "JLLWrappers", "Libdl"]
git-tree-sha1 = "69ffb934a5c5b7e086a0b4fee3427db2556fba6e"
uuid = "3b182d85-2403-5c21-9c21-1e1f0cc25472"
version = "1.3.16+0"

[[deps.Grisu]]
git-tree-sha1 = "53bb909d1151e57e2484c3d1b53e19552b887fb2"
uuid = "42e2da0e-8278-4e71-bc24-59509adca0fe"
version = "1.0.2"

[[deps.HTTP]]
deps = ["Base64", "CodecZlib", "ConcurrentUtilities", "Dates", "ExceptionUnwrapping", "Logging", "LoggingExtras", "MbedTLS", "NetworkOptions", "OpenSSL", "PrecompileTools", "Random", "SimpleBufferStream", "Sockets", "URIs", "UUIDs"]
git-tree-sha1 = "51059d23c8bb67911a2e6fd5130229113735fc7e"
uuid = "cd3eb016-35fb-5094-929b-558a96fad6f3"
version = "1.11.0"

[[deps.HarfBuzz_jll]]
deps = ["Artifacts", "Cairo_jll", "Fontconfig_jll", "FreeType2_jll", "Glib_jll", "Graphite2_jll", "JLLWrappers", "Libdl", "Libffi_jll"]
git-tree-sha1 = "f923f9a774fcf3f5cb761bfa43aeadd689714813"
uuid = "2e76f6c2-a576-52d4-95c1-20adfe4de566"
version = "8.5.1+0"

[[deps.HypergeometricFunctions]]
deps = ["Gamma", "LinearAlgebra"]
git-tree-sha1 = "31bb6c92405c084617facc1d7ed9eb6c402d061e"
uuid = "34004b35-14d8-5ef3-9330-4cdb6864b03a"
version = "0.3.30"

[[deps.InlineStrings]]
git-tree-sha1 = "8f3d257792a522b4601c24a577954b0a8cd7334d"
uuid = "842dd82b-1e85-43dc-bf29-5d0ee9dffc48"
version = "1.4.5"

    [deps.InlineStrings.extensions]
    ArrowTypesExt = "ArrowTypes"
    ParsersExt = "Parsers"

    [deps.InlineStrings.weakdeps]
    ArrowTypes = "31f734f8-188a-4ce0-8406-c8a06bd891cd"
    Parsers = "69de0a69-1ddd-5017-9359-2bf0b02dc9f0"

[[deps.IntegerMathUtils]]
git-tree-sha1 = "c72458f1962faeb003bf23cbdb75164fe6280906"
uuid = "18e54dd8-cb9d-406c-a71d-865a43cbb235"
version = "0.1.4"

[[deps.InteractiveUtils]]
deps = ["Markdown"]
uuid = "b77e0a4c-d291-57a0-90e8-8db25a27a240"
version = "1.11.0"

[[deps.Interpolations]]
deps = ["Adapt", "AxisAlgorithms", "ChainRulesCore", "LinearAlgebra", "OffsetArrays", "Random", "Ratios", "SharedArrays", "SparseArrays", "StaticArrays", "WoodburyMatrices"]
git-tree-sha1 = "48922d06068130f87e43edef52382e6a94305ae6"
uuid = "a98d9a8b-a2ab-59e6-89dd-64a1c18fca59"
version = "0.16.3"

    [deps.Interpolations.extensions]
    InterpolationsForwardDiffExt = "ForwardDiff"
    InterpolationsUnitfulExt = "Unitful"

    [deps.Interpolations.weakdeps]
    ForwardDiff = "f6369f11-7733-5829-9624-2563aa707210"
    Unitful = "1986cc42-f94f-5a68-af5c-568840ba703d"

[[deps.InverseFunctions]]
git-tree-sha1 = "a779299d77cd080bf77b97535acecd73e1c5e5cb"
uuid = "3587e190-3f89-42d0-90ee-14403ec27112"
version = "0.1.17"
weakdeps = ["Dates", "Test"]

    [deps.InverseFunctions.extensions]
    InverseFunctionsDatesExt = "Dates"
    InverseFunctionsTestExt = "Test"

[[deps.InvertedIndices]]
git-tree-sha1 = "6da3c4316095de0f5ee2ebd875df8721e7e0bdbe"
uuid = "41ab1584-1d38-5bbf-9106-f11c6c58b48f"
version = "1.3.1"

[[deps.IrrationalConstants]]
git-tree-sha1 = "b2d91fe939cae05960e760110b328288867b5758"
uuid = "92d709cd-6900-40b7-9082-c6be49f344b6"
version = "0.2.6"

[[deps.IteratorInterfaceExtensions]]
git-tree-sha1 = "a3f24677c21f5bbe9d2a714f95dcd58337fb2856"
uuid = "82899510-4779-5014-852e-03e436cf321d"
version = "1.0.0"

[[deps.JLFzf]]
deps = ["REPL", "Random", "fzf_jll"]
git-tree-sha1 = "82f7acdc599b65e0f8ccd270ffa1467c21cb647b"
uuid = "1019f520-868f-41f5-a6de-eb00f4b6a39c"
version = "0.1.11"

[[deps.JLLWrappers]]
deps = ["Artifacts", "Preferences"]
git-tree-sha1 = "7204148362dafe5fe6a273f855b8ccbe4df8173e"
uuid = "692b3bcd-3c85-4b1f-b108-f13ce0eb3210"
version = "1.8.0"

[[deps.JSON]]
deps = ["Dates", "Logging", "Parsers", "PrecompileTools", "StructUtils", "UUIDs", "Unicode"]
git-tree-sha1 = "c89d196f5ffb64bfbf80985b699ea913b0d2c211"
uuid = "682c06a0-de6a-54ab-a142-c8b1cf79cde6"
version = "1.6.1"

    [deps.JSON.extensions]
    JSONArrowExt = ["ArrowTypes"]

    [deps.JSON.weakdeps]
    ArrowTypes = "31f734f8-188a-4ce0-8406-c8a06bd891cd"

[[deps.JpegTurbo_jll]]
deps = ["Artifacts", "JLLWrappers", "Libdl"]
git-tree-sha1 = "1dae3057da6f2b9c857afef03177bbdc7c4afe92"
uuid = "aacddb02-875f-59d6-b918-886e6ef4fbf8"
version = "3.2.0+0"

[[deps.JuliaSyntaxHighlighting]]
deps = ["StyledStrings"]
uuid = "ac6e5ff7-fb65-4e79-a425-ec3bc9c03011"
version = "1.12.0"

[[deps.KernelDensity]]
deps = ["Distributions", "DocStringExtensions", "FFTA", "Interpolations", "StatsBase"]
git-tree-sha1 = "9eda8292dd3268b3b7ec9df21bbfac24e177ec52"
uuid = "5ab0869b-81aa-558d-bb23-cbf5423bbe9b"
version = "0.6.12"

[[deps.LAME_jll]]
deps = ["Artifacts", "JLLWrappers", "Libdl"]
git-tree-sha1 = "059aabebaa7c82ccb853dd4a0ee9d17796f7e1bc"
uuid = "c1c5ebd0-6772-5130-a774-d5fcae4a789d"
version = "3.100.3+0"

[[deps.LERC_jll]]
deps = ["Artifacts", "JLLWrappers", "Libdl"]
git-tree-sha1 = "17b94ecafcfa45e8360a4fc9ca6b583b049e4e37"
uuid = "88015f11-f218-50d7-93a8-a6af411a945d"
version = "4.1.0+0"

[[deps.LLVMOpenMP_jll]]
deps = ["Artifacts", "JLLWrappers", "Libdl"]
git-tree-sha1 = "b7970cef8ae1c990ba0c09cd8bdc1145e006632f"
uuid = "1d63c593-3942-5779-bab2-d838dc0a180e"
version = "22.1.7+0"

[[deps.LaTeXStrings]]
git-tree-sha1 = "dda21b8cbd6a6c40d9d02a73230f9d70fed6918c"
uuid = "b964fa9f-0449-5b57-a5c2-d3ea65f4040f"
version = "1.4.0"

[[deps.Latexify]]
deps = ["Formatting", "InteractiveUtils", "LaTeXStrings", "MacroTools", "Markdown", "Printf", "Requires"]
git-tree-sha1 = "1a43be956d433b5d0321197150c2f94e16c0aaa0"
uuid = "23fbe1c1-3f47-55db-b15f-69d7ec21a316"
version = "0.15.16"

[[deps.LibCURL]]
deps = ["LibCURL_jll", "MozillaCACerts_jll"]
uuid = "b27032c2-a3e7-50c8-80cd-2d36dbcbfd21"
version = "0.6.4"

[[deps.LibCURL_jll]]
deps = ["Artifacts", "LibSSH2_jll", "Libdl", "OpenSSL_jll", "Zlib_jll", "nghttp2_jll"]
uuid = "deac9b47-8bc7-5906-a0fe-35ac56dc84c0"
version = "8.15.0+0"

[[deps.LibGit2]]
deps = ["LibGit2_jll", "NetworkOptions", "Printf", "SHA"]
uuid = "76f85450-5226-5b5a-8eaa-529ad045b433"
version = "1.11.0"

[[deps.LibGit2_jll]]
deps = ["Artifacts", "LibSSH2_jll", "Libdl", "OpenSSL_jll"]
uuid = "e37daf67-58a4-590a-8e99-b0245dd2ffc5"
version = "1.9.0+0"

[[deps.LibSSH2_jll]]
deps = ["Artifacts", "Libdl", "OpenSSL_jll"]
uuid = "29816b5a-b9ab-546f-933c-edad1886dfa8"
version = "1.11.3+1"

[[deps.Libdl]]
uuid = "8f399da3-3557-5675-b5ff-fb832c97cbdb"
version = "1.11.0"

[[deps.Libffi_jll]]
deps = ["Artifacts", "JLLWrappers", "Libdl"]
git-tree-sha1 = "c8da7e6a91781c41a863611c7e966098d783c57a"
uuid = "e9f186c6-92d2-5b65-8a66-fee21dc1b490"
version = "3.4.7+0"

[[deps.Libglvnd_jll]]
deps = ["Artifacts", "JLLWrappers", "Libdl", "Xorg_libX11_jll", "Xorg_libXext_jll"]
git-tree-sha1 = "d36c21b9e7c172a44a10484125024495e2625ac0"
uuid = "7e76a0d4-f3c7-5321-8279-8d96eeed0f29"
version = "1.7.1+1"

[[deps.Libiconv_jll]]
deps = ["Artifacts", "JLLWrappers", "Libdl"]
git-tree-sha1 = "be484f5c92fad0bd8acfef35fe017900b0b73809"
uuid = "94ce4f54-9a6c-5748-9c1c-f9c7231a4531"
version = "1.18.0+0"

[[deps.Libmount_jll]]
deps = ["Artifacts", "JLLWrappers", "Libdl"]
git-tree-sha1 = "cc3ad4faf30015a3e8094c9b5b7f19e85bdf2386"
uuid = "4b2f31a3-9ecc-558c-b454-b3730dcb73e9"
version = "2.42.0+0"

[[deps.Libtiff_jll]]
deps = ["Artifacts", "JLLWrappers", "JpegTurbo_jll", "LERC_jll", "Libdl", "XZ_jll", "Zlib_jll", "Zstd_jll"]
git-tree-sha1 = "aebd334d06cee9f24cea70bd19a39749daf73881"
uuid = "89763e89-9b03-5906-acba-b20f662cd828"
version = "4.7.3+0"

[[deps.Libuuid_jll]]
deps = ["Artifacts", "JLLWrappers", "Libdl"]
git-tree-sha1 = "d620582b1f0cbe2c72dd1d5bd195a9ce73370ab1"
uuid = "38a345b3-de98-5d2b-a5d3-14cd9215e700"
version = "2.42.0+0"

[[deps.LinearAlgebra]]
deps = ["Libdl", "OpenBLAS_jll", "libblastrampoline_jll"]
uuid = "37e2e46d-f89d-539d-b4ee-838fcccc9c8e"
version = "1.12.0"

[[deps.LogExpFunctions]]
deps = ["DocStringExtensions", "IrrationalConstants", "LinearAlgebra"]
git-tree-sha1 = "bba2d9aa057d8f126415de240573e86a8f39d2a1"
uuid = "2ab3a3ac-af41-5b50-aa03-7779005ae688"
version = "1.0.1"

    [deps.LogExpFunctions.extensions]
    LogExpFunctionsChainRulesCoreExt = "ChainRulesCore"
    LogExpFunctionsChangesOfVariablesExt = "ChangesOfVariables"
    LogExpFunctionsInverseFunctionsExt = "InverseFunctions"

    [deps.LogExpFunctions.weakdeps]
    ChainRulesCore = "d360d2e6-b24c-11e9-a2a3-2a2ae2dbcce4"
    ChangesOfVariables = "9e997f8a-9a97-42d5-a9f1-ce6bfc15e2c0"
    InverseFunctions = "3587e190-3f89-42d0-90ee-14403ec27112"

[[deps.Logging]]
uuid = "56ddb016-857b-54e1-b83d-db4d58db5568"
version = "1.11.0"

[[deps.LoggingExtras]]
deps = ["Dates", "Logging"]
git-tree-sha1 = "f00544d95982ea270145636c181ceda21c4e2575"
uuid = "e6f89c97-d47a-5376-807f-9c37f3926c36"
version = "1.2.0"

[[deps.MacroTools]]
git-tree-sha1 = "1e0228a030642014fe5cfe68c2c0a818f9e3f522"
uuid = "1914dd2f-81c6-5fcd-8719-6d5c9610ff09"
version = "0.5.16"

[[deps.Markdown]]
deps = ["Base64", "JuliaSyntaxHighlighting", "StyledStrings"]
uuid = "d6f4376e-aef5-505a-96c1-9c027394607a"
version = "1.11.0"

[[deps.MbedTLS]]
deps = ["Dates", "MbedTLS_jll", "MozillaCACerts_jll", "NetworkOptions", "Random", "Sockets"]
git-tree-sha1 = "8785729fa736197687541f7053f6d8ab7fc44f92"
uuid = "739be429-bea8-5141-9913-cc70e7f3736d"
version = "1.1.10"

[[deps.MbedTLS_jll]]
deps = ["Artifacts", "JLLWrappers", "Libdl"]
git-tree-sha1 = "ff69a2b1330bcb730b9ac1ab7dd680176f5896b8"
uuid = "c8ffd9c3-330d-5841-b78e-0817d7145fa1"
version = "2.28.1010+0"

[[deps.Measures]]
git-tree-sha1 = "b513cedd20d9c914783d8ad83d08120702bf2c77"
uuid = "442fdcdd-2543-5da2-b0f3-8c86c306513e"
version = "0.3.3"

[[deps.Missings]]
deps = ["DataAPI"]
git-tree-sha1 = "ec4f7fbeab05d7747bdf98eb74d130a2a2ed298d"
uuid = "e1d29d7a-bbdc-5cf2-9ac0-f12de2c33e28"
version = "1.2.0"

[[deps.Mmap]]
uuid = "a63ad114-7e13-5084-954f-fe012c677804"
version = "1.11.0"

[[deps.MozillaCACerts_jll]]
uuid = "14a3606d-f60d-562e-9121-12d972cd8159"
version = "2025.11.4"

[[deps.MuladdMacro]]
deps = ["PrecompileTools"]
git-tree-sha1 = "283bf85d4a767481dd924dff0eee1735e95f449e"
uuid = "46d2c3a1-f734-5fdb-9937-b9b9aeba4221"
version = "0.2.7"

[[deps.MultivariateStats]]
deps = ["Arpack", "Distributions", "LinearAlgebra", "SparseArrays", "Statistics", "StatsAPI", "StatsBase"]
git-tree-sha1 = "7c3ff68a904d0f7404e5d2f7f5bc667934d8d616"
uuid = "6f286f6a-111f-5878-ab1e-185364afe411"
version = "0.10.4"

[[deps.NaNMath]]
deps = ["OpenLibm_jll"]
git-tree-sha1 = "dbd2e8cd2c1c27f0b584f6661b4309609c5a685e"
uuid = "77ba4419-2d1f-58cd-9bb1-8ffee604a2e3"
version = "1.1.4"

[[deps.NearestNeighbors]]
deps = ["AbstractTrees", "Distances", "StaticArrays"]
git-tree-sha1 = "576eb4656529c12e77a46b17c23103dfba9fa570"
uuid = "b8a86587-4115-5ab1-83bc-aa920d37bbce"
version = "0.4.29"

[[deps.NetworkOptions]]
uuid = "ca575930-c2e3-43a9-ace4-1e988b2c1908"
version = "1.3.0"

[[deps.Observables]]
git-tree-sha1 = "7438a59546cf62428fc9d1bc94729146d37a7225"
uuid = "510215fc-4207-5dde-b226-833fc4488ee2"
version = "0.5.5"

[[deps.OffsetArrays]]
git-tree-sha1 = "117432e406b5c023f665fa73dc26e79ec3630151"
uuid = "6fe1bfb0-de20-5000-8ca7-80f57d26f881"
version = "1.17.0"
weakdeps = ["Adapt"]

    [deps.OffsetArrays.extensions]
    OffsetArraysAdaptExt = "Adapt"

[[deps.Ogg_jll]]
deps = ["Artifacts", "JLLWrappers", "Libdl"]
git-tree-sha1 = "b6aa4566bb7ae78498a5e68943863fa8b5231b59"
uuid = "e7412a2a-1a6e-54c0-be00-318e2571c051"
version = "1.3.6+0"

[[deps.OpenBLAS_jll]]
deps = ["Artifacts", "CompilerSupportLibraries_jll", "Libdl"]
uuid = "4536629a-c528-5b80-bd46-f80d51c5b363"
version = "0.3.29+0"

[[deps.OpenLibm_jll]]
deps = ["Artifacts", "Libdl"]
uuid = "05823500-19ac-5b8b-9628-191a04bc5112"
version = "0.8.7+0"

[[deps.OpenSSL]]
deps = ["BitFlags", "Dates", "MozillaCACerts_jll", "NetworkOptions", "OpenSSL_jll", "Sockets"]
git-tree-sha1 = "1d1aaa7d449b58415f97d2839c318b70ffb525a0"
uuid = "4d8831e6-92b7-49fb-bdf8-b643e874388c"
version = "1.6.1"

[[deps.OpenSSL_jll]]
deps = ["Artifacts", "Libdl"]
uuid = "458c3c95-2e84-50aa-8efc-19380b2a3a95"
version = "3.5.4+0"

[[deps.OpenSpecFun_jll]]
deps = ["Artifacts", "CompilerSupportLibraries_jll", "JLLWrappers", "Libdl"]
git-tree-sha1 = "1346c9208249809840c91b26703912dff463d335"
uuid = "efe28fd5-8261-553b-a9e1-b2916fc3738e"
version = "0.5.6+0"

[[deps.Opus_jll]]
deps = ["Artifacts", "JLLWrappers", "Libdl"]
git-tree-sha1 = "e2bb57a313a74b8104064b7efd01406c0a50d2ff"
uuid = "91d4177d-7536-5919-b921-800302f37372"
version = "1.6.1+0"

[[deps.OrderedCollections]]
git-tree-sha1 = "05f45c2e0de6259db764adbfd2f1dc6d3f8de13c"
uuid = "bac558e1-5e72-5ebc-8fee-abe8a469f55d"
version = "2.0.1"

[[deps.PCRE2_jll]]
deps = ["Artifacts", "Libdl"]
uuid = "efcefdf7-47ab-520b-bdef-62a2eaa19f15"
version = "10.44.0+1"

[[deps.PDMats]]
deps = ["LinearAlgebra", "SparseArrays", "SuiteSparse"]
git-tree-sha1 = "123266c25174ef6c8d4718920abc206452cf8de6"
uuid = "90014a1f-27ba-587c-ab20-58faa44d9150"
version = "0.11.41"
weakdeps = ["StatsBase"]

    [deps.PDMats.extensions]
    StatsBaseExt = "StatsBase"

[[deps.Pango_jll]]
deps = ["Artifacts", "Cairo_jll", "Fontconfig_jll", "FreeType2_jll", "FriBidi_jll", "Glib_jll", "HarfBuzz_jll", "JLLWrappers", "Libdl"]
git-tree-sha1 = "58e5ed5e386e156bd93e86b305ebd21ac63d2d04"
uuid = "36c8627f-9965-5494-a995-c6b170f724f3"
version = "1.57.1+0"

[[deps.Parsers]]
deps = ["Dates", "PrecompileTools", "UUIDs"]
git-tree-sha1 = "32a4e09c5f29402573d673901778a0e03b0807b9"
uuid = "69de0a69-1ddd-5017-9359-2bf0b02dc9f0"
version = "2.8.6"

[[deps.Pixman_jll]]
deps = ["Artifacts", "CompilerSupportLibraries_jll", "JLLWrappers", "LLVMOpenMP_jll", "Libdl"]
git-tree-sha1 = "e4a6721aa89e62e5d4217c0b21bd714263779dda"
uuid = "30392449-352a-5448-841d-b1acce4e97dc"
version = "0.46.4+0"

[[deps.Pkg]]
deps = ["Artifacts", "Dates", "Downloads", "FileWatching", "LibGit2", "Libdl", "Logging", "Markdown", "Printf", "Random", "SHA", "TOML", "Tar", "UUIDs", "p7zip_jll"]
uuid = "44cfe95a-1eb2-52ea-b672-e2afdf69b78f"
version = "1.12.1"
weakdeps = ["REPL"]

    [deps.Pkg.extensions]
    REPLExt = "REPL"

[[deps.PlotThemes]]
deps = ["PlotUtils", "Statistics"]
git-tree-sha1 = "41031ef3a1be6f5bbbf3e8073f210556daeae5ca"
uuid = "ccf2f8ad-2431-5c83-bf29-c5338b663b6a"
version = "3.3.0"

[[deps.PlotUtils]]
deps = ["ColorSchemes", "Colors", "Dates", "PrecompileTools", "Printf", "Random", "Reexport", "StableRNGs", "Statistics"]
git-tree-sha1 = "26ca162858917496748aad52bb5d3be4d26a228a"
uuid = "995b91a9-d308-5afd-9ec6-746e21dbc043"
version = "1.4.4"

[[deps.Plots]]
deps = ["Base64", "Contour", "Dates", "Downloads", "FFMPEG", "FixedPointNumbers", "GR", "JLFzf", "JSON", "LaTeXStrings", "Latexify", "LinearAlgebra", "Measures", "NaNMath", "Pkg", "PlotThemes", "PlotUtils", "PrecompileTools", "Printf", "REPL", "Random", "RecipesBase", "RecipesPipeline", "Reexport", "RelocatableFolders", "Requires", "Scratch", "Showoff", "SparseArrays", "Statistics", "StatsBase", "TOML", "UUIDs", "UnicodeFun", "UnitfulLatexify", "Unzip"]
git-tree-sha1 = "fd2476993d84cedaaf6a03cf1a291d9acc18f70e"
uuid = "91a5bcdd-55d7-5caf-9e0b-520d859cae80"
version = "1.41.0"

    [deps.Plots.extensions]
    FileIOExt = "FileIO"
    GeometryBasicsExt = "GeometryBasics"
    IJuliaExt = "IJulia"
    ImageInTerminalExt = "ImageInTerminal"
    UnitfulExt = "Unitful"

    [deps.Plots.weakdeps]
    FileIO = "5789e2e9-d7fb-5bc7-8068-2c6fae9b9549"
    GeometryBasics = "5c1252a2-5f33-56bf-86c9-59e7332b4326"
    IJulia = "7073ff75-c697-5162-941a-fcdaad2a7d2a"
    ImageInTerminal = "d8c32880-2388-543b-8c61-d9f865259254"
    Unitful = "1986cc42-f94f-5a68-af5c-568840ba703d"

[[deps.PooledArrays]]
deps = ["DataAPI", "Future"]
git-tree-sha1 = "36d8b4b899628fb92c2749eb488d884a926614d3"
uuid = "2dfb63ee-cc39-5dd5-95bd-886bf059d720"
version = "1.4.3"

[[deps.PrecompileTools]]
deps = ["Preferences"]
git-tree-sha1 = "edbeefc7a4889f528644251bdb5fc9ab5348bc2c"
uuid = "aea7be01-6a6a-4083-8856-8a6e6704d82a"
version = "1.3.4"

[[deps.Preferences]]
deps = ["TOML"]
git-tree-sha1 = "8b770b60760d4451834fe79dd483e318eee709c4"
uuid = "21216c6a-2e73-6563-6e65-726566657250"
version = "1.5.2"

[[deps.PrettyTables]]
deps = ["Crayons", "LaTeXStrings", "Markdown", "PrecompileTools", "Printf", "REPL", "Reexport", "StringManipulation", "Tables"]
git-tree-sha1 = "807a56f504aa08838a11e9a0727c3d704f90c44b"
uuid = "08abe8d2-0d0c-5749-adfa-8a2ac140af0d"
version = "3.4.4"

    [deps.PrettyTables.extensions]
    PrettyTablesExcelExt = "XLSX"
    PrettyTablesTypstryExt = "Typstry"

    [deps.PrettyTables.weakdeps]
    Typstry = "f0ed7684-a786-439e-b1e3-3b82803b501e"
    XLSX = "fdbf4ff8-1666-58a4-91e7-1b58723a45e0"

[[deps.Primes]]
deps = ["IntegerMathUtils"]
git-tree-sha1 = "25cdd1d20cd005b52fc12cb6be3f75faaf59bb9b"
uuid = "27ebfcd6-29c5-5fa9-bf4b-fb8fc14df3ae"
version = "0.5.7"

[[deps.Printf]]
deps = ["Unicode"]
uuid = "de0858da-6303-5e67-8744-51eddeeeb8d7"
version = "1.11.0"

[[deps.PtrArrays]]
git-tree-sha1 = "4fbbafbc6251b883f4d2705356f3641f3652a7fe"
uuid = "43287f4e-b6f4-7ad1-bb20-aadabca52c3d"
version = "1.4.0"

[[deps.Qt6Base_jll]]
deps = ["Artifacts", "CompilerSupportLibraries_jll", "Fontconfig_jll", "Glib_jll", "JLLWrappers", "Libdl", "Libglvnd_jll", "OpenSSL_jll", "Vulkan_Loader_jll", "Xorg_libSM_jll", "Xorg_libXext_jll", "Xorg_libXrender_jll", "Xorg_libxcb_jll", "Xorg_xcb_util_cursor_jll", "Xorg_xcb_util_image_jll", "Xorg_xcb_util_keysyms_jll", "Xorg_xcb_util_renderutil_jll", "Xorg_xcb_util_wm_jll", "Zlib_jll", "libinput_jll", "xkbcommon_jll"]
git-tree-sha1 = "144895f6166994730ee7ff8113b981fc360638f1"
uuid = "c0090381-4147-56d7-9ebc-da0b1113ec56"
version = "6.10.2+2"

[[deps.Qt6Declarative_jll]]
deps = ["Artifacts", "JLLWrappers", "Libdl", "Qt6Base_jll", "Qt6ShaderTools_jll", "Qt6Svg_jll"]
git-tree-sha1 = "159d253ab126d5b29230cf53521899bea4ef4648"
uuid = "629bc702-f1f5-5709-abd5-49b8460ea067"
version = "6.10.2+2"

[[deps.Qt6ShaderTools_jll]]
deps = ["Artifacts", "JLLWrappers", "Libdl", "Qt6Base_jll"]
git-tree-sha1 = "4d85eedf69d875982c46643f6b4f66919d7e157b"
uuid = "ce943373-25bb-56aa-8eca-768745ed7b5a"
version = "6.10.2+1"

[[deps.Qt6Svg_jll]]
deps = ["Artifacts", "JLLWrappers", "Libdl", "Qt6Base_jll"]
git-tree-sha1 = "81587ff5ff25a4e1115ce191e36285ede0334c9d"
uuid = "6de9746b-f93d-5813-b365-ba18ad4a9cf3"
version = "6.10.2+0"

[[deps.Qt6Wayland_jll]]
deps = ["Artifacts", "JLLWrappers", "Libdl", "Qt6Base_jll", "Qt6Declarative_jll"]
git-tree-sha1 = "672c938b4b4e3e0169a07a5f227029d4905456f2"
uuid = "e99dba38-086e-5de3-a5b1-6e4c66e897c3"
version = "6.10.2+1"

[[deps.QuadGK]]
deps = ["DataStructures", "LinearAlgebra"]
git-tree-sha1 = "5e8e8b0ab68215d7a2b14b9921a946fee794749e"
uuid = "1fd47b50-473d-5c70-9696-f719f8f3bcdc"
version = "2.11.3"

    [deps.QuadGK.extensions]
    QuadGKEnzymeExt = "Enzyme"

    [deps.QuadGK.weakdeps]
    Enzyme = "7da242da-08ed-463a-9acd-ee780be4f1d9"

[[deps.REPL]]
deps = ["InteractiveUtils", "JuliaSyntaxHighlighting", "Markdown", "Sockets", "StyledStrings", "Unicode"]
uuid = "3fa0cd96-eef1-5676-8a61-b3b8758bbffb"
version = "1.11.0"

[[deps.Random]]
deps = ["SHA"]
uuid = "9a3f8284-a2c9-5f02-9a11-845980a1fd5c"
version = "1.11.0"

[[deps.Ratios]]
deps = ["Requires"]
git-tree-sha1 = "1342a47bf3260ee108163042310d26f2be5ec90b"
uuid = "c84ed2f1-dad5-54f0-aa8e-dbefe2724439"
version = "0.4.5"
weakdeps = ["FixedPointNumbers"]

    [deps.Ratios.extensions]
    RatiosFixedPointNumbersExt = "FixedPointNumbers"

[[deps.RecipesBase]]
deps = ["PrecompileTools"]
git-tree-sha1 = "5c3d09cc4f31f5fc6af001c250bf1278733100ff"
uuid = "3cdcf5f2-1ef4-517c-9805-6587b60abb01"
version = "1.3.4"

[[deps.RecipesPipeline]]
deps = ["Dates", "NaNMath", "PlotUtils", "PrecompileTools", "RecipesBase"]
git-tree-sha1 = "45cf9fd0ca5839d06ef333c8201714e888486342"
uuid = "01d81517-befc-4cb6-b9ec-a95719d0359c"
version = "0.6.12"

[[deps.Reexport]]
git-tree-sha1 = "45e428421666073eab6f2da5c9d310d99bb12f9b"
uuid = "189a3867-3050-52da-a836-e630ba90ab69"
version = "1.2.2"

[[deps.RelocatableFolders]]
deps = ["SHA", "Scratch"]
git-tree-sha1 = "ffdaf70d81cf6ff22c2b6e733c900c3321cab864"
uuid = "05181044-ff0b-4ac5-8273-598c1e38db00"
version = "1.0.1"

[[deps.Requires]]
deps = ["UUIDs"]
git-tree-sha1 = "62389eeff14780bfe55195b7204c0d8738436d64"
uuid = "ae029012-a4dd-5104-9daa-d747884805df"
version = "1.3.1"

[[deps.Rmath]]
deps = ["Random", "Rmath_jll"]
git-tree-sha1 = "5b3d50eb374cea306873b371d3f8d3915a018f0b"
uuid = "79098fc4-a85e-5d69-aa6a-4863f24498fa"
version = "0.9.0"

[[deps.Rmath_jll]]
deps = ["Artifacts", "JLLWrappers", "Libdl"]
git-tree-sha1 = "58cdd8fb2201a6267e1db87ff148dd6c1dbd8ad8"
uuid = "f50d1b31-88e8-58de-be2c-1cc44531875f"
version = "0.5.1+0"

[[deps.Roots]]
deps = ["Accessors", "CommonSolve", "Printf"]
git-tree-sha1 = "7fb25a964849d90a0446366cdefca822e0e84900"
uuid = "f2b01f46-fcfa-551c-844a-d8ac1e96c665"
version = "3.0.6"

    [deps.Roots.extensions]
    RootsChainRulesCoreExt = "ChainRulesCore"
    RootsForwardDiffExt = "ForwardDiff"
    RootsIntervalRootFindingExt = "IntervalRootFinding"
    RootsSymPyExt = "SymPy"
    RootsSymPyPythonCallExt = "SymPyPythonCall"
    RootsUnitfulExt = "Unitful"

    [deps.Roots.weakdeps]
    ChainRulesCore = "d360d2e6-b24c-11e9-a2a3-2a2ae2dbcce4"
    ForwardDiff = "f6369f11-7733-5829-9624-2563aa707210"
    IntervalRootFinding = "d2bf35a9-74e0-55ec-b149-d360ff49b807"
    SymPy = "24249f21-da20-56a4-8eb1-6a02cf4ae2e6"
    SymPyPythonCall = "bc8888f7-b21e-4b7c-a06a-5d9c9496438c"
    Unitful = "1986cc42-f94f-5a68-af5c-568840ba703d"

[[deps.SHA]]
uuid = "ea8e919c-243c-51af-8825-aaa63cd721ce"
version = "0.7.0"

[[deps.Scratch]]
deps = ["Dates"]
git-tree-sha1 = "9b81b8393e50b7d4e6d0a9f14e192294d3b7c109"
uuid = "6c6a2e73-6563-6170-7368-637461726353"
version = "1.3.0"

[[deps.SentinelArrays]]
deps = ["Dates", "Random"]
git-tree-sha1 = "084c47c7c5ce5cfecefa0a98dff69eb3646b5a80"
uuid = "91c51154-3ec4-41a3-a24f-3f23e20d615c"
version = "1.4.10"

[[deps.Serialization]]
uuid = "9e88b42a-f829-5b0c-bbe9-9e923198166b"
version = "1.11.0"

[[deps.SharedArrays]]
deps = ["Distributed", "Mmap", "Random", "Serialization"]
uuid = "1a1011a3-84de-559e-8e89-a11a2f7dc383"
version = "1.11.0"

[[deps.ShiftedArrays]]
git-tree-sha1 = "503688b59397b3307443af35cd953a13e8005c16"
uuid = "1277b4bf-5013-50f5-be3d-901d8477a67a"
version = "2.0.0"

[[deps.Showoff]]
deps = ["Dates", "Grisu"]
git-tree-sha1 = "91eddf657aca81df9ae6ceb20b959ae5653ad1de"
uuid = "992d4aef-0814-514b-bc4d-f2e9a6c4116f"
version = "1.0.3"

[[deps.SimpleBufferStream]]
git-tree-sha1 = "f305871d2f381d21527c770d4788c06c097c9bc1"
uuid = "777ac1f9-54b0-4bf8-805c-2214025038e7"
version = "1.2.0"

[[deps.Sockets]]
uuid = "6462fe0b-24de-5631-8697-dd941f90decc"
version = "1.11.0"

[[deps.SortingAlgorithms]]
deps = ["DataStructures"]
git-tree-sha1 = "13cd91cc9be159e3f4d95b857fa2aa383b53772a"
uuid = "a2af1166-a08f-5f64-846c-94a0d3cef48c"
version = "1.2.3"

[[deps.SparseArrays]]
deps = ["Libdl", "LinearAlgebra", "Random", "Serialization", "SuiteSparse_jll"]
uuid = "2f01184e-e22b-5df5-ae63-d93ebab69eaf"
version = "1.12.0"

[[deps.SpecialFunctions]]
deps = ["IrrationalConstants", "LogExpFunctions", "OpenLibm_jll", "OpenSpecFun_jll"]
git-tree-sha1 = "6547cbdd8ce32efba0d21c5a40fa96d1a3548f9f"
uuid = "276daf66-3868-5448-9aa4-cd146d93841b"
version = "2.8.0"
weakdeps = ["ChainRulesCore"]

    [deps.SpecialFunctions.extensions]
    SpecialFunctionsChainRulesCoreExt = "ChainRulesCore"

[[deps.StableRNGs]]
deps = ["Random"]
git-tree-sha1 = "4f96c596b8c8258cc7d3b19797854d368f243ddc"
uuid = "860ef19b-820b-49d6-a774-d7a799459cd3"
version = "1.0.4"

[[deps.StaticArrays]]
deps = ["LinearAlgebra", "PrecompileTools", "Random", "StaticArraysCore"]
git-tree-sha1 = "246a8bb2e6667f832eea063c3a56aef96429a3db"
uuid = "90137ffa-7385-5640-81b9-e52037218182"
version = "1.9.18"
weakdeps = ["ChainRulesCore", "Statistics"]

    [deps.StaticArrays.extensions]
    StaticArraysChainRulesCoreExt = "ChainRulesCore"
    StaticArraysStatisticsExt = "Statistics"

[[deps.StaticArraysCore]]
git-tree-sha1 = "6ab403037779dae8c514bad259f32a447262455a"
uuid = "1e83bf80-4336-4d27-bf5d-d5a4f845583c"
version = "1.4.4"

[[deps.Statistics]]
deps = ["LinearAlgebra"]
git-tree-sha1 = "ae3bb1eb3bba077cd276bc5cfc337cc65c3075c0"
uuid = "10745b16-79ce-11e8-11f9-7d13ad32a3b2"
version = "1.11.1"
weakdeps = ["SparseArrays"]

    [deps.Statistics.extensions]
    SparseArraysExt = ["SparseArrays"]

[[deps.StatsAPI]]
deps = ["LinearAlgebra"]
git-tree-sha1 = "178ed29fd5b2a2cfc3bd31c13375ae925623ff36"
uuid = "82ae8749-77ed-4fe6-ae5f-f523153014b0"
version = "1.8.0"

[[deps.StatsBase]]
deps = ["AliasTables", "DataAPI", "DataStructures", "IrrationalConstants", "LinearAlgebra", "LogExpFunctions", "Missings", "Printf", "Random", "SortingAlgorithms", "SparseArrays", "Statistics", "StatsAPI"]
git-tree-sha1 = "e4d7a1a0edc20af42689ea6f4f3587a2175d50ee"
uuid = "2913bbd2-ae8a-5f71-8c99-4fb6c76f3a91"
version = "0.34.12"

[[deps.StatsFuns]]
deps = ["HypergeometricFunctions", "IrrationalConstants", "LogExpFunctions", "Reexport", "Rmath", "SpecialFunctions"]
git-tree-sha1 = "91a5737baed20ee31f3faea0e51f57461f6a689e"
uuid = "4c63d2b9-4356-54db-8cca-17b64c39e42c"
version = "2.2.1"
weakdeps = ["ChainRulesCore", "InverseFunctions"]

    [deps.StatsFuns.extensions]
    StatsFunsChainRulesCoreExt = "ChainRulesCore"
    StatsFunsInverseFunctionsExt = "InverseFunctions"

[[deps.StatsModels]]
deps = ["DataAPI", "DataStructures", "LinearAlgebra", "Printf", "REPL", "ShiftedArrays", "SparseArrays", "StatsAPI", "StatsBase", "StatsFuns", "Tables"]
git-tree-sha1 = "0db41c4e0d9f3fa195395a6401a8290752c9cd3d"
uuid = "3eaba693-59b7-5ba5-a881-562e759f1c8d"
version = "0.7.10"

[[deps.StatsPlots]]
deps = ["AbstractFFTs", "Clustering", "DataStructures", "Distributions", "Interpolations", "KernelDensity", "LinearAlgebra", "MultivariateStats", "NaNMath", "Observables", "Plots", "RecipesBase", "RecipesPipeline", "Reexport", "StatsBase", "TableOperations", "Tables", "Widgets"]
git-tree-sha1 = "88cf3587711d9ad0a55722d339a013c4c56c5bbc"
uuid = "f3b207a7-027a-5e70-b257-86293d7955fd"
version = "0.15.8"

[[deps.StringManipulation]]
deps = ["PrecompileTools"]
git-tree-sha1 = "8a90c1d77c3277a5d43b83927b3cbe2c70a37484"
uuid = "892a3eda-7b42-436c-8928-eab12a02cf0e"
version = "0.4.7"

[[deps.StructUtils]]
deps = ["Dates", "UUIDs"]
git-tree-sha1 = "82bee338d650aa515f31866c460cb7e3bcef90b8"
uuid = "ec057cc2-7a8d-4b58-b3b3-92acb9f63b42"
version = "2.8.2"

    [deps.StructUtils.extensions]
    StructUtilsMeasurementsExt = ["Measurements"]
    StructUtilsStaticArraysCoreExt = ["StaticArraysCore"]
    StructUtilsTablesExt = ["Tables"]

    [deps.StructUtils.weakdeps]
    Measurements = "eff96d63-e80a-5855-80a2-b1b0885c5ab7"
    StaticArraysCore = "1e83bf80-4336-4d27-bf5d-d5a4f845583c"
    Tables = "bd369af6-aec1-5ad0-b16a-f7cc5008161c"

[[deps.StyledStrings]]
uuid = "f489334b-da3d-4c2e-b8f0-e476e12c162b"
version = "1.11.0"

[[deps.SuiteSparse]]
deps = ["Libdl", "LinearAlgebra", "Serialization", "SparseArrays"]
uuid = "4607b0f0-06f3-5cda-b6b1-a6196a1729e9"

[[deps.SuiteSparse_jll]]
deps = ["Artifacts", "Libdl", "libblastrampoline_jll"]
uuid = "bea87d4a-7f5b-5778-9afe-8cc45184846c"
version = "7.8.3+2"

[[deps.TOML]]
deps = ["Dates"]
uuid = "fa267f1f-6049-4f14-aa54-33bafae1ed76"
version = "1.0.3"

[[deps.TableOperations]]
deps = ["SentinelArrays", "Tables", "Test"]
git-tree-sha1 = "e383c87cf2a1dc41fa30c093b2a19877c83e1bc1"
uuid = "ab02a1b2-a7df-11e8-156e-fb1833f50b87"
version = "1.2.0"

[[deps.TableTraits]]
deps = ["IteratorInterfaceExtensions"]
git-tree-sha1 = "c06b2f539df1c6efa794486abfb6ed2022561a39"
uuid = "3783bdb8-4a98-5b6b-af9a-565f29a5fe9c"
version = "1.0.1"

[[deps.Tables]]
deps = ["DataAPI", "DataValueInterfaces", "IteratorInterfaceExtensions", "OrderedCollections", "TableTraits"]
git-tree-sha1 = "0f38a06c83f0007bbab3cf911262841c9a0f07e0"
uuid = "bd369af6-aec1-5ad0-b16a-f7cc5008161c"
version = "1.13.0"

[[deps.Tar]]
deps = ["ArgTools", "SHA"]
uuid = "a4e569a6-e804-4fa4-b0f3-eef7a1d5b13e"
version = "1.10.0"

[[deps.TensorCore]]
deps = ["LinearAlgebra"]
git-tree-sha1 = "1feb45f88d133a655e001435632f019a9a1bcdb6"
uuid = "62fd8b95-f654-4bbd-a8a5-9c27f68ccd50"
version = "0.1.1"

[[deps.Test]]
deps = ["InteractiveUtils", "Logging", "Random", "Serialization"]
uuid = "8dfed614-e22c-5e08-85e1-65c5234f0b40"
version = "1.11.0"

[[deps.TranscodingStreams]]
git-tree-sha1 = "0c45878dcfdcfa8480052b6ab162cdd138781742"
uuid = "3bb67fe8-82b1-5028-8e26-92a6c54297fa"
version = "0.11.3"

[[deps.URIs]]
git-tree-sha1 = "3b0738bd7c5645641845da25cbd99800b8718689"
uuid = "5c2747f8-b7ea-4ff2-ba2e-563bfd36b1d4"
version = "1.6.2"

[[deps.UUIDs]]
deps = ["Random", "SHA"]
uuid = "cf7118a7-6976-5b1a-9a39-7adc72f591a4"
version = "1.11.0"

[[deps.Unicode]]
uuid = "4ec0a83e-493e-50e2-b9ac-8f72acf5a8f5"
version = "1.11.0"

[[deps.UnicodeFun]]
deps = ["REPL"]
git-tree-sha1 = "53915e50200959667e78a92a418594b428dffddf"
uuid = "1cfade01-22cf-5700-b092-accc4b62d6e1"
version = "0.4.1"

[[deps.Unitful]]
deps = ["Dates", "LinearAlgebra", "Random"]
git-tree-sha1 = "6258d453843c466d84c17a58732dda5deeb8d3af"
uuid = "1986cc42-f94f-5a68-af5c-568840ba703d"
version = "1.24.0"

    [deps.Unitful.extensions]
    ConstructionBaseUnitfulExt = "ConstructionBase"
    ForwardDiffExt = "ForwardDiff"
    InverseFunctionsUnitfulExt = "InverseFunctions"
    PrintfExt = "Printf"

    [deps.Unitful.weakdeps]
    ConstructionBase = "187b0558-2788-49d3-abe0-74a17ed4e7c9"
    ForwardDiff = "f6369f11-7733-5829-9624-2563aa707210"
    InverseFunctions = "3587e190-3f89-42d0-90ee-14403ec27112"
    Printf = "de0858da-6303-5e67-8744-51eddeeeb8d7"

[[deps.UnitfulLatexify]]
deps = ["LaTeXStrings", "Latexify", "Unitful"]
git-tree-sha1 = "975c354fcd5f7e1ddcc1f1a23e6e091d99e99bc8"
uuid = "45397f5d-5981-4c77-b2b3-fc36d6e9b728"
version = "1.6.4"

[[deps.Unzip]]
git-tree-sha1 = "ca0969166a028236229f63514992fc073799bb78"
uuid = "41fe7b60-77ed-43a1-b4f0-825fd5a5650d"
version = "0.2.0"

[[deps.Vulkan_Loader_jll]]
deps = ["Artifacts", "JLLWrappers", "Libdl", "Wayland_jll", "Xorg_libX11_jll", "Xorg_libXrandr_jll", "xkbcommon_jll"]
git-tree-sha1 = "2f0486047a07670caad3a81a075d2e518acc5c59"
uuid = "a44049a8-05dd-5a78-86c9-5fde0876e88c"
version = "1.3.243+0"

[[deps.Wayland_jll]]
deps = ["Artifacts", "EpollShim_jll", "Expat_jll", "JLLWrappers", "Libdl", "Libffi_jll"]
git-tree-sha1 = "96478df35bbc2f3e1e791bc7a3d0eeee559e60e9"
uuid = "a2964d1f-97da-50d4-b82a-358c7fce9d89"
version = "1.24.0+0"

[[deps.Widgets]]
deps = ["Colors", "Dates", "Observables", "OrderedCollections"]
git-tree-sha1 = "cab29ed70d9355a28b95b1798007ff3a00eefc91"
uuid = "cc8bc4a8-27d6-5769-a93b-9d913e69aa62"
version = "0.6.8"

[[deps.WoodburyMatrices]]
deps = ["LinearAlgebra", "SparseArrays"]
git-tree-sha1 = "248a7031b3da79a127f14e5dc5f417e26f9f6db7"
uuid = "efce3f68-66dc-5838-9240-27a6d6f5f9b6"
version = "1.1.0"

[[deps.XZ_jll]]
deps = ["Artifacts", "JLLWrappers", "Libdl"]
git-tree-sha1 = "b29c22e245d092b8b4e8d3c09ad7baa586d9f573"
uuid = "ffd25f8a-64ca-5728-b0f7-c24cf3aae800"
version = "5.8.3+0"

[[deps.Xorg_libICE_jll]]
deps = ["Artifacts", "JLLWrappers", "Libdl"]
git-tree-sha1 = "a3ea76ee3f4facd7a64684f9af25310825ee3668"
uuid = "f67eecfb-183a-506d-b269-f58e52b52d7c"
version = "1.1.2+0"

[[deps.Xorg_libSM_jll]]
deps = ["Artifacts", "JLLWrappers", "Libdl", "Xorg_libICE_jll"]
git-tree-sha1 = "9c7ad99c629a44f81e7799eb05ec2746abb5d588"
uuid = "c834827a-8449-5923-a945-d239c165b7dd"
version = "1.2.6+0"

[[deps.Xorg_libX11_jll]]
deps = ["Artifacts", "JLLWrappers", "Libdl", "Xorg_libxcb_jll", "Xorg_xtrans_jll"]
git-tree-sha1 = "808090ede1d41644447dd5cbafced4731c56bd2f"
uuid = "4f6342f7-b3d2-589e-9d20-edeb45f2b2bc"
version = "1.8.13+0"

[[deps.Xorg_libXau_jll]]
deps = ["Artifacts", "JLLWrappers", "Libdl"]
git-tree-sha1 = "aa1261ebbac3ccc8d16558ae6799524c450ed16b"
uuid = "0c0b7dd1-d40b-584c-a123-a41640f87eec"
version = "1.0.13+0"

[[deps.Xorg_libXcursor_jll]]
deps = ["Artifacts", "JLLWrappers", "Libdl", "Xorg_libXfixes_jll", "Xorg_libXrender_jll"]
git-tree-sha1 = "6c74ca84bbabc18c4547014765d194ff0b4dc9da"
uuid = "935fb764-8cf2-53bf-bb30-45bb1f8bf724"
version = "1.2.4+0"

[[deps.Xorg_libXdmcp_jll]]
deps = ["Artifacts", "JLLWrappers", "Libdl"]
git-tree-sha1 = "52858d64353db33a56e13c341d7bf44cd0d7b309"
uuid = "a3789734-cfe1-5b06-b2d0-1dd0d9d62d05"
version = "1.1.6+0"

[[deps.Xorg_libXext_jll]]
deps = ["Artifacts", "JLLWrappers", "Libdl", "Xorg_libX11_jll"]
git-tree-sha1 = "1a4a26870bf1e5d26cd585e38038d399d7e65706"
uuid = "1082639a-0dae-5f34-9b06-72781eeb8cb3"
version = "1.3.8+0"

[[deps.Xorg_libXfixes_jll]]
deps = ["Artifacts", "JLLWrappers", "Libdl", "Xorg_libX11_jll"]
git-tree-sha1 = "75e00946e43621e09d431d9b95818ee751e6b2ef"
uuid = "d091e8ba-531a-589c-9de9-94069b037ed8"
version = "6.0.2+0"

[[deps.Xorg_libXi_jll]]
deps = ["Artifacts", "JLLWrappers", "Libdl", "Xorg_libXext_jll", "Xorg_libXfixes_jll"]
git-tree-sha1 = "a376af5c7ae60d29825164db40787f15c80c7c54"
uuid = "a51aa0fd-4e3c-5386-b890-e753decda492"
version = "1.8.3+0"

[[deps.Xorg_libXinerama_jll]]
deps = ["Artifacts", "JLLWrappers", "Libdl", "Xorg_libXext_jll"]
git-tree-sha1 = "0ba01bc7396896a4ace8aab67db31403c71628f4"
uuid = "d1454406-59df-5ea1-beac-c340f2130bc3"
version = "1.1.7+0"

[[deps.Xorg_libXrandr_jll]]
deps = ["Artifacts", "JLLWrappers", "Libdl", "Xorg_libXext_jll", "Xorg_libXrender_jll"]
git-tree-sha1 = "6c174ef70c96c76f4c3f4d3cfbe09d018bcd1b53"
uuid = "ec84b674-ba8e-5d96-8ba1-2a689ba10484"
version = "1.5.6+0"

[[deps.Xorg_libXrender_jll]]
deps = ["Artifacts", "JLLWrappers", "Libdl", "Xorg_libX11_jll"]
git-tree-sha1 = "7ed9347888fac59a618302ee38216dd0379c480d"
uuid = "ea2f1a96-1ddc-540d-b46f-429655e07cfa"
version = "0.9.12+0"

[[deps.Xorg_libpciaccess_jll]]
deps = ["Artifacts", "JLLWrappers", "Libdl", "Zlib_jll"]
git-tree-sha1 = "58972370b81423fc546c56a60ed1a009450177c3"
uuid = "a65dc6b1-eb27-53a1-bb3e-dea574b5389e"
version = "0.19.0+0"

[[deps.Xorg_libxcb_jll]]
deps = ["Artifacts", "JLLWrappers", "Libdl", "Xorg_libXau_jll", "Xorg_libXdmcp_jll"]
git-tree-sha1 = "bfcaf7ec088eaba362093393fe11aa141fa15422"
uuid = "c7cfdc94-dc32-55de-ac96-5a1b8d977c5b"
version = "1.17.1+0"

[[deps.Xorg_libxkbfile_jll]]
deps = ["Artifacts", "JLLWrappers", "Libdl", "Xorg_libX11_jll"]
git-tree-sha1 = "ed756a03e95fff88d8f738ebc2849431bdd4fd1a"
uuid = "cc61e674-0454-545c-8b26-ed2c68acab7a"
version = "1.2.0+0"

[[deps.Xorg_xcb_util_cursor_jll]]
deps = ["Artifacts", "JLLWrappers", "Libdl", "Xorg_xcb_util_image_jll", "Xorg_xcb_util_jll", "Xorg_xcb_util_renderutil_jll"]
git-tree-sha1 = "9750dc53819eba4e9a20be42349a6d3b86c7cdf8"
uuid = "e920d4aa-a673-5f3a-b3d7-f755a4d47c43"
version = "0.1.6+0"

[[deps.Xorg_xcb_util_image_jll]]
deps = ["Artifacts", "JLLWrappers", "Libdl", "Xorg_xcb_util_jll"]
git-tree-sha1 = "f4fc02e384b74418679983a97385644b67e1263b"
uuid = "12413925-8142-5f55-bb0e-6d7ca50bb09b"
version = "0.4.1+0"

[[deps.Xorg_xcb_util_jll]]
deps = ["Artifacts", "JLLWrappers", "Libdl", "Xorg_libxcb_jll"]
git-tree-sha1 = "68da27247e7d8d8dafd1fcf0c3654ad6506f5f97"
uuid = "2def613f-5ad1-5310-b15b-b15d46f528f5"
version = "0.4.1+0"

[[deps.Xorg_xcb_util_keysyms_jll]]
deps = ["Artifacts", "JLLWrappers", "Libdl", "Xorg_xcb_util_jll"]
git-tree-sha1 = "44ec54b0e2acd408b0fb361e1e9244c60c9c3dd4"
uuid = "975044d2-76e6-5fbe-bf08-97ce7c6574c7"
version = "0.4.1+0"

[[deps.Xorg_xcb_util_renderutil_jll]]
deps = ["Artifacts", "JLLWrappers", "Libdl", "Xorg_xcb_util_jll"]
git-tree-sha1 = "5b0263b6d080716a02544c55fdff2c8d7f9a16a0"
uuid = "0d47668e-0667-5a69-a72c-f761630bfb7e"
version = "0.3.10+0"

[[deps.Xorg_xcb_util_wm_jll]]
deps = ["Artifacts", "JLLWrappers", "Libdl", "Xorg_xcb_util_jll"]
git-tree-sha1 = "f233c83cad1fa0e70b7771e0e21b061a116f2763"
uuid = "c22f9ab0-d5fe-5066-847c-f4bb1cd4e361"
version = "0.4.2+0"

[[deps.Xorg_xkbcomp_jll]]
deps = ["Artifacts", "JLLWrappers", "Libdl", "Xorg_libxkbfile_jll"]
git-tree-sha1 = "801a858fc9fb90c11ffddee1801bb06a738bda9b"
uuid = "35661453-b289-5fab-8a00-3d9160c6a3a4"
version = "1.4.7+0"

[[deps.Xorg_xkeyboard_config_jll]]
deps = ["Artifacts", "JLLWrappers", "Libdl", "Xorg_xkbcomp_jll"]
git-tree-sha1 = "2e59214e017a55cb87474a00fa76035c82ac0e17"
uuid = "33bec58e-1273-512f-9401-5d533626f822"
version = "2.47.0+2"

[[deps.Xorg_xtrans_jll]]
deps = ["Artifacts", "JLLWrappers", "Libdl"]
git-tree-sha1 = "a63799ff68005991f9d9491b6e95bd3478d783cb"
uuid = "c5fb5394-a638-5e4d-96e5-b29de1b5cf10"
version = "1.6.0+0"

[[deps.Zlib_jll]]
deps = ["Libdl"]
uuid = "83775a58-1f1d-513f-b197-d71354ab007a"
version = "1.3.1+2"

[[deps.Zstd_jll]]
deps = ["Artifacts", "JLLWrappers", "Libdl"]
git-tree-sha1 = "446b23e73536f84e8037f5dce465e92275f6a308"
uuid = "3161d3a3-bdf6-5164-811a-617609db77b4"
version = "1.5.7+1"

[[deps.eudev_jll]]
deps = ["Artifacts", "JLLWrappers", "Libdl"]
git-tree-sha1 = "c3b0e6196d50eab0c5ed34021aaa0bb463489510"
uuid = "35ca27e7-8b34-5b7f-bca9-bdc33f59eb06"
version = "3.2.14+0"

[[deps.fzf_jll]]
deps = ["Artifacts", "JLLWrappers", "Libdl"]
git-tree-sha1 = "b6a34e0e0960190ac2a4363a1bd003504772d631"
uuid = "214eeab7-80f7-51ab-84ad-2988db7cef09"
version = "0.61.1+0"

[[deps.libaom_jll]]
deps = ["Artifacts", "JLLWrappers", "Libdl"]
git-tree-sha1 = "850b06095ee71f0135d644ffd8a52850699581ed"
uuid = "a4ae2306-e953-59d6-aa16-d00cac43593b"
version = "3.13.3+0"

[[deps.libass_jll]]
deps = ["Artifacts", "Bzip2_jll", "FreeType2_jll", "FriBidi_jll", "HarfBuzz_jll", "JLLWrappers", "Libdl", "Zlib_jll"]
git-tree-sha1 = "125eedcb0a4a0bba65b657251ce1d27c8714e9d6"
uuid = "0ac62f75-1d6f-5e53-bd7c-93b484bb37c0"
version = "0.17.4+0"

[[deps.libblastrampoline_jll]]
deps = ["Artifacts", "Libdl"]
uuid = "8e850b90-86db-534c-a0d3-1478176c7d93"
version = "5.15.0+0"

[[deps.libdecor_jll]]
deps = ["Artifacts", "Dbus_jll", "JLLWrappers", "Libdl", "Libglvnd_jll", "Pango_jll", "Wayland_jll", "xkbcommon_jll"]
git-tree-sha1 = "9bf7903af251d2050b467f76bdbe57ce541f7f4f"
uuid = "1183f4f0-6f2a-5f1a-908b-139f9cdfea6f"
version = "0.2.2+0"

[[deps.libdrm_jll]]
deps = ["Artifacts", "JLLWrappers", "Libdl", "Xorg_libpciaccess_jll"]
git-tree-sha1 = "28e57478e8a160d346a19c28b3fffb9273bcc9c2"
uuid = "8e53e030-5e6c-5a89-a30b-be5b7263a166"
version = "2.4.134+0"

[[deps.libevdev_jll]]
deps = ["Artifacts", "JLLWrappers", "Libdl"]
git-tree-sha1 = "56d643b57b188d30cccc25e331d416d3d358e557"
uuid = "2db6ffa8-e38f-5e21-84af-90c45d0032cc"
version = "1.13.4+0"

[[deps.libfdk_aac_jll]]
deps = ["Artifacts", "JLLWrappers", "Libdl"]
git-tree-sha1 = "646634dd19587a56ee2f1199563ec056c5f228df"
uuid = "f638f0a6-7fb0-5443-88ba-1cc74229b280"
version = "2.0.4+0"

[[deps.libinput_jll]]
deps = ["Artifacts", "JLLWrappers", "Libdl", "eudev_jll", "libevdev_jll", "mtdev_jll"]
git-tree-sha1 = "91d05d7f4a9f67205bd6cf395e488009fe85b499"
uuid = "36db933b-70db-51c0-b978-0f229ee0e533"
version = "1.28.1+0"

[[deps.libpng_jll]]
deps = ["Artifacts", "JLLWrappers", "Libdl", "Zlib_jll"]
git-tree-sha1 = "e51150d5ab85cee6fc36726850f0e627ad2e4aba"
uuid = "b53b4c65-9356-5827-b1ea-8c7a1a84506f"
version = "1.6.58+0"

[[deps.libva_jll]]
deps = ["Artifacts", "JLLWrappers", "Libdl", "Xorg_libX11_jll", "Xorg_libXext_jll", "Xorg_libXfixes_jll", "libdrm_jll"]
git-tree-sha1 = "7dbf96baae3310fe2fa0df0ccbb3c6288d5816c9"
uuid = "9a156e7d-b971-5f62-b2c9-67348b8fb97c"
version = "2.23.0+0"

[[deps.libvorbis_jll]]
deps = ["Artifacts", "JLLWrappers", "Libdl", "Ogg_jll"]
git-tree-sha1 = "11e1772e7f3cc987e9d3de991dd4f6b2602663a5"
uuid = "f27f6e37-5d2b-51aa-960f-b287f2bc3b7a"
version = "1.3.8+0"

[[deps.mtdev_jll]]
deps = ["Artifacts", "JLLWrappers", "Libdl"]
git-tree-sha1 = "b4d631fd51f2e9cdd93724ae25b2efc198b059b1"
uuid = "009596ad-96f7-51b1-9f1b-5ce2d5e8a71e"
version = "1.1.7+0"

[[deps.nghttp2_jll]]
deps = ["Artifacts", "Libdl"]
uuid = "8e850ede-7688-5339-a07c-302acd2aaf8d"
version = "1.64.0+1"

[[deps.p7zip_jll]]
deps = ["Artifacts", "CompilerSupportLibraries_jll", "Libdl"]
uuid = "3f19e933-33d8-53b3-aaab-bd5110c3b7a0"
version = "17.7.0+0"

[[deps.x264_jll]]
deps = ["Artifacts", "JLLWrappers", "Libdl"]
git-tree-sha1 = "14cc7083fc6dff3cc44f2bc435ee96d06ed79aa7"
uuid = "1270edf5-f2f9-52d2-97e9-ab00b5d0237a"
version = "10164.0.1+0"

[[deps.x265_jll]]
deps = ["Artifacts", "JLLWrappers", "Libdl"]
git-tree-sha1 = "e7b67590c14d487e734dcb925924c5dc43ec85f3"
uuid = "dfaa095f-4041-5dcd-9319-2fabd8486b76"
version = "4.1.0+0"

[[deps.xkbcommon_jll]]
deps = ["Artifacts", "JLLWrappers", "Libdl", "Xorg_libxcb_jll", "Xorg_xkeyboard_config_jll"]
git-tree-sha1 = "a1fc6507a40bf504527d0d4067d718f8e179b2b8"
uuid = "d8fb68d0-12a3-5cfd-a85a-d49703b185fd"
version = "1.13.0+0"
"""

# ╔═╡ Cell order:
# ╠═da7aca01-0000-11f1-9a01-000000000001
# ╟─da7aca02-0000-11f1-9a01-000000000002
# ╟─da7aca03-0000-11f1-9a01-000000000003
# ╠═da7aca04-0000-11f1-9a01-000000000004
# ╠═da7aca05-0000-11f1-9a01-000000000005
# ╠═da7aca06-0000-11f1-9a01-000000000006
# ╟─da7aca07-0000-11f1-9a01-000000000007
# ╠═da7aca08-0000-11f1-9a01-000000000008
# ╠═da7aca09-0000-11f1-9a01-000000000009
# ╟─da7aca23-0000-11f1-9a01-000000000023
# ╠═da7aca24-0000-11f1-9a01-000000000024
# ╠═da7aca25-0000-11f1-9a01-000000000025
# ╠═da7aca26-0000-11f1-9a01-000000000026
# ╟─da7aca35-0000-11f1-9a01-000000000035
# ╠═da7aca36-0000-11f1-9a01-000000000036
# ╠═da7aca37-0000-11f1-9a01-000000000037
# ╠═da7aca38-0000-11f1-9a01-000000000038
# ╟─da7aca39-0000-11f1-9a01-000000000039
# ╠═da7aca40-0000-11f1-9a01-000000000040
# ╠═da7aca41-0000-11f1-9a01-000000000041
# ╠═da7aca42-0000-11f1-9a01-000000000042
# ╟─da7aca10-0000-11f1-9a01-000000000010
# ╠═da7aca11-0000-11f1-9a01-000000000011
# ╠═da7aca12-0000-11f1-9a01-000000000012
# ╠═da7aca13-0000-11f1-9a01-000000000013
# ╟─da7aca14-0000-11f1-9a01-000000000014
# ╠═da7aca15-0000-11f1-9a01-000000000015
# ╠═da7aca16-0000-11f1-9a01-000000000016
# ╠═da7aca17-0000-11f1-9a01-000000000017
# ╟─da7aca27-0000-11f1-9a01-000000000027
# ╠═da7aca28-0000-11f1-9a01-000000000028
# ╠═da7aca29-0000-11f1-9a01-000000000029
# ╠═da7aca30-0000-11f1-9a01-000000000030
# ╟─da7aca31-0000-11f1-9a01-000000000031
# ╠═da7aca32-0000-11f1-9a01-000000000032
# ╠═da7aca33-0000-11f1-9a01-000000000033
# ╠═da7aca34-0000-11f1-9a01-000000000034
# ╟─da7aca43-0000-11f1-9a01-000000000043
# ╠═da7aca44-0000-11f1-9a01-000000000044
# ╠═da7aca45-0000-11f1-9a01-000000000045
# ╠═da7aca46-0000-11f1-9a01-000000000046
# ╟─da7aca47-0000-11f1-9a01-000000000047
# ╠═da7aca48-0000-11f1-9a01-000000000048
# ╠═da7aca49-0000-11f1-9a01-000000000049
# ╠═da7aca50-0000-11f1-9a01-000000000050
# ╟─da7aca51-0000-11f1-9a01-000000000051
# ╠═da7aca52-0000-11f1-9a01-000000000052
# ╠═da7aca53-0000-11f1-9a01-000000000053
# ╠═da7aca54-0000-11f1-9a01-000000000054
# ╟─da7aca18-0000-11f1-9a01-000000000018
# ╠═da7aca19-0000-11f1-9a01-000000000019
# ╠═da7aca20-0000-11f1-9a01-000000000020
# ╠═da7aca21-0000-11f1-9a01-000000000021
# ╟─da7aca55-0000-11f1-9a01-000000000055
# ╠═da7aca56-0000-11f1-9a01-000000000056
# ╠═da7aca57-0000-11f1-9a01-000000000057
# ╠═da7aca58-0000-11f1-9a01-000000000058
# ╟─da7aca22-0000-11f1-9a01-000000000022
# ╟─00000000-0000-0000-0000-000000000001
# ╟─00000000-0000-0000-0000-000000000002
