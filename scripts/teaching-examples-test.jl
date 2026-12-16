# julia --project=validation --threads=2 scripts/teaching-examples-test.jl
using Test, REPL

function check_chapter(scope, chapter)
    pages = filter(f -> startswith(f, chapter * "-") && endswith(f, ".jl"), readdir())
    @test !isempty(pages)
    for page in pages
        @testset "$page" begin
            open("actual.txt", "w") do io
                redirect_stdout(io) do
                    Base.include(REPL.softscope, scope, abspath(page))
                end
            end
            @test strip(read("actual.txt", String)) == strip(read(splitext(page)[1] * ".expected", String))
        end
    end
end

function check_recipe(number, checks)
    prefix = "starter_" * lpad(number, 2, '0') * "_"
    file = only(filter(f -> startswith(f, prefix) && endswith(f, ".jl"), readdir()))
    @testset "$file" begin
        scope = Module(gensym(:recipe))
        Base.include(scope, abspath(file))
        Core.eval(scope, :(using Test))
        Core.eval(scope, checks)
    end
end

mktempdir() do dir
    run(`node $(joinpath(@__DIR__, "export-teaching-examples.mjs")) $dir`)
    cd(dir) do
        @testset "掲載コードと出力" begin
            # 受講者が保存する2ファイルを使い、試行の集計から参加者情報の結合までを追う。
            for file in ("rt_data.csv", "participants.csv")
                cp(joinpath(@__DIR__, "..", "public", "data", file), file)
            end
            trials = Module(:Trials)
            check_chapter(trials, "l14")
            check_chapter(trials, "l15")
            Core.eval(trials, :(using Test))
            Core.eval(trials, quote
                @test size(df) == (12, 4)
                @test size(slow, 1) == 2
                @test eltype(df.correct) == Bool
                @test size(correct_trials) == (10, 4)
                @test combine(groupby(correct_trials, :cond), nrow => :n).n == [5, 5]
                @test size(joined) == (12, 6)
                @test count(ismissing, joined.age) == 4
                @test diff(combine(gd, :rt => mean => :avg).avg) ≈ [82.65]
            end)

            # 中級3の Dual を中級5の尤度関数へそのまま渡せるか。
            scope = Module(:Ordinal)
            check_chapter(scope, "m03")
            check_chapter(scope, "m05")
            Core.eval(scope, :(using Test))
            Core.eval(scope, quote
                t = [-0.5, 0.0, 0.0, 0.5]
                d = [1.0, 0.0, 0.0, 0.0]
                f(v) = ordered_logit_loglik(v, x, y_ord, 4)
                h = 1e-5
                @test f(Dual.(t, d)).der ≈ (f(t + h*d) - f(t - h*d)) / (2h) rtol=1e-6
                @test stable_softmax([1e20, 1e20]) == [0.5, 0.5]
            end)
            check_chapter(Module(:Hierarchical), "a05")
            check_chapter(Module(:Correspondence), "a06")
        end
        @testset "配布レシピ" begin
            mkpath("data/raw")
            write("data/raw/rt_trials.csv", "cond,rt\nA,200\nA,NA\nA,300\nB,220\nB,4000\n,240\n")
            check_recipe(1, quote
                @test summary_df.n == [2, 1]
                @test summary_df.mean_rt == [250, 220]
                @test ismissing(summary_df.se_rt[2])
                @test isfile("output/summary_by_cond.csv")
            end)
            check_recipe(2, :(@test paired_report([2,3,4], [1,1,3]).improved_count == 3))
            check_recipe(3, quote
                @test pred_band.p_hat ≈ predict(m, new_df)
                @test all(pred_band.p_low .<= pred_band.p_hat .<= pred_band.p_high)
            end)
            check_recipe(4, :(@test length(fixef(m_max)) == length(fixef(m_red)) + 1))
            check_recipe(5, :(@test filesize("fig1_publication.pdf") > 0))
            check_recipe(6, quote
                result = simulate_power()
                @test 0 < result.power < 1
                @test simulate_power() == result
            end)
            check_recipe(7, :(@test all(isfinite, integrate_rk4(mutual_inhib!, [0.12, 0.08], p, 0.05, 400))))
            check_recipe(8, :(@test ismissing(clean_rt_summary([220.0]).se)))
            check_recipe(9, quote
                rng = Xoshiro(22)
                @test isfinite(kfold_ridge_rmse(rand(rng, 40, 3), rand(rng, 40)).mean_rmse)
            end)
            check_recipe(10, quote
                data = DataFrame(x=Union{Missing,Float64}[1, 2], subject=["0001", "0002"])
                audit() = write_verified_contract("audit.csv", data; required_cols=[:x, :subject])
                for bad in (Inf, -Inf, NaN, missing)
                    data.x[2] = bad
                    @test_throws ArgumentError audit()
                end
                @test !isfile("audit.csv")
                data.x[2] = 2
                receipt = audit()
                @test CSV.read(receipt.path, DataFrame; types=receipt.types) == data
                @test length(receipt.sha256) == 64
            end)
        end
    end
end
