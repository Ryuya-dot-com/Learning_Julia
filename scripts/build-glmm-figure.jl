# julia --project=validation scripts/build-glmm-figure.jl
include(joinpath(@__DIR__, "..", "public", "data", "glmm-probabilities.jl"))

# 図では S1, S2, … の順で添字を使う。文字列の辞書順とは異なる。
open(joinpath(@__DIR__, "..", "src", "data", "glmmPredictions.json"), "w") do io
    println(io, "{")
    println(io, "  \"beta\": ", binary_beta, ",")
    println(io, "  \"people\": ", [by_person["S$i"] for i in 1:n_binary_subj], ",")
    println(io, "  \"items\": ", [by_item["I$i"] for i in 1:n_binary_item], ",")
    println(io, "  \"marginal\": ", marginal_probability)
    println(io, "}")
end
