# rt_data.csv があるフォルダで実行します。反応時間はミリ秒です。
using CSV, DataFrames, Statistics, Printf

df = CSV.read("rt_data.csv", DataFrame)
ids = sort(unique(df.id))

function compare_times(rows, label, ids)
    # 参加者ごとに2条件を横に並べ、同じ人の中で引きます。
    means = combine(groupby(rows, [:id, :cond]), :rt => mean => :avg)
    paired = unstack(means, :id, :cond, :avg)
    sort!(paired, :id)
    @assert paired.id == ids
    gaps = paired.incong .- paired.cong
    @assert !any(ismissing, gaps)

    # すべての試行を条件ごとにまとめた場合とも比べます。
    pooled = mean(rows.rt[rows.cond .== "incong"]) -
             mean(rows.rt[rows.cond .== "cong"])
    println(label, "  n=", nrow(rows))
    for (id, gap) in zip(paired.id, gaps)
        @printf("%s  %.2f\n", id, gap)
    end
    @printf("paired=%.2f  pooled=%.2f\n", mean(gaps), pooled)
end

compare_times(df[df.correct, :], "correct", ids)
compare_times(df, "all", ids)
