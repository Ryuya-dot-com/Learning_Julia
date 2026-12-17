# 二項GLMMで2条件の予測確率を比較する
# このファイルを保存したフォルダでJuliaを起動し、次の2行を順番に実行する。
# import Pkg; Pkg.activate("."); Pkg.add(["MixedModels", "GLM", "DataFrames", "Distributions", "Effects"])
# include("glmm-probabilities.jl")
# 表を読むには first(pred, 6)、切片を0にした予測と分布で平均した予測を比べるには (fixed_zero_probability, marginal_probability) を入力。
# Julia 1.12.6 / MixedModels 5.8.0 / Effects 1.7.1
using MixedModels, GLM, DataFrames, Distributions, Random, Statistics, Effects

# 参加者80人が16項目に1度ずつ答える合成データ
rng_binary = Xoshiro(3403)
n_binary_subj, n_binary_item = 80, 16
u_binary = randn(rng_binary, n_binary_subj) .* 0.7
v_binary = randn(rng_binary, n_binary_item) .* 0.5
binary_subj, binary_item, binary_condition, response = Int[], Int[], Int[], Int[]
for s in 1:n_binary_subj, i in 1:n_binary_item
    c = isodd(s + i) ? 1 : 0
    probability = 1 / (1 + exp(-(-0.5 + 0.9 * c + u_binary[s] + v_binary[i])))
    push!(binary_subj, s); push!(binary_item, i); push!(binary_condition, c)
    push!(response, rand(rng_binary) < probability)
end
binary_df = DataFrame(subj = string.("S", binary_subj),
    item = string.("I", binary_item), condition = binary_condition,
    response = response)

m_binary = fit(MixedModel,
    @formula(response ~ 1 + condition + (1 | subj) + (1 | item)),
    binary_df, Bernoulli(); progress = false)

# 参加者・項目のランダム切片は互いに独立な正規分布を仮定。和の標準偏差を使う。
binary_beta = coef(m_binary)
binary_subj_sd = first(m_binary.σs.subj)
binary_item_sd = first(m_binary.σs.item)
binary_random_sd = hypot(binary_subj_sd, binary_item_sd)
normal_grid = quantile.(Normal(), ((1:20_000) .- 0.5) ./ 20_000)
logistic_glmm(x) = inv(1 + exp(-x))
probability_to_odds(p) = p / (1 - p)

fixed_zero_probability = [
    logistic_glmm(binary_beta[1] + binary_beta[2] * c) for c in (0, 1)
]
# 標準正規分布を等確率の2万区間に分け、各区間の中央の確率に対応する分位点で近似する。
marginal_probability = [
    mean(logistic_glmm.(binary_beta[1] + binary_beta[2] * c .+
                        binary_random_sd .* normal_grid)) for c in (0, 1)
]
conditional_or = exp(binary_beta[2])
marginal_or = probability_to_odds(marginal_probability[2]) /
              probability_to_odds(marginal_probability[1])
# 参照グリッドを明示し、逆リンクで確率に戻す。固定効果だけの手計算と照合する。
grid = effects(Dict(:condition => [0, 1]), m_binary; invlink=AutoInvLink())
@assert grid.response ≈ fixed_zero_probability

# 同じ参加者と項目の組について、条件を0、1に入れ替えて予測する。
# 実際に観測したのは片方の条件。参加者・項目ごとの推定ランダム切片を使う。
pred = DataFrame(subj=repeat(binary_df.subj, inner=2),
                 item=repeat(binary_df.item, inner=2),
                 condition=repeat([0, 1], nrow(binary_df)))
re = raneftables(m_binary)
function intercepts(table)
    df = DataFrame(table)
    return Dict(df[:, 1] .=> df[:, "(Intercept)"])
end
by_person = intercepts(re.subj)
by_item = intercepts(re.item)
prob = [logistic_glmm(binary_beta[1] + binary_beta[2] * c +
                      by_person[s] + by_item[i]) for (s, i, c) in eachrow(pred)]
pred.p = prob
# 新しい予測用の表で同じモデルを呼び出して照合する。
# この版の predict では応答列に数値が必要なため、仮の0を置く。
check_grid = select(pred, :subj, :item, :condition)
check_grid.response = zeros(Int, nrow(check_grid))
@assert prob ≈ predict(m_binary, check_grid; type=:response, new_re_levels=:error)
# 両条件の予測のうち実際に観測した条件だけを取り出し、推定時の値との差を調べる。
observed = pred.condition .== repeat(binary_df.condition, inner = 2)
max_fitted_gap = maximum(abs.(prob[observed] .- fitted(m_binary)))
@assert all(isapprox.(probability_to_odds.(prob[2:2:end]) ./
                     probability_to_odds.(prob[1:2:end]), conditional_or))

# S1 が新しい項目に答える場合。:population は未知の項目の切片だけを0にする。
new_item = DataFrame(subj = ["S1", "S1"], item = ["new", "new"],
                     condition = [0, 1], response = [0, 0])
s1_zero = predict(m_binary, new_item; type = :response, new_re_levels = :population)
s1_link = binary_beta[1] .+ binary_beta[2] .* new_item.condition .+ by_person["S1"]
@assert s1_zero ≈ logistic_glmm.(s1_link)

# ターミナルからこのファイルを直接実行した場合の要約
if abspath(PROGRAM_FILE) == @__FILE__
    println((fixed_zero = fixed_zero_probability, marginal = marginal_probability))
    println((conditional_or = conditional_or, marginal_or = marginal_or))
    println(first(pred, 6))
end
