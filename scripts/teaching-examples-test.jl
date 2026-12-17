# julia --project=validation --threads=2 scripts/teaching-examples-test.jl
using Test, REPL

ARGS in ([], ["--chapters"]) || error("usage: teaching-examples-test.jl [--chapters]")

function example_output(scope, file)
    open("actual.txt", "w") do io
        redirect_stdout(io) do
            Base.include(REPL.softscope, scope, abspath(file))
        end
    end
    return chomp(read("actual.txt", String))
end

function check_chapter(scope, chapter; after_page = nothing)
    pages = filter(f -> startswith(f, chapter * "-") && endswith(f, ".jl"), readdir())
    @test !isempty(pages)
    for page in pages
        @testset "$page" begin
            actual = example_output(scope, page)
            expected = strip(read(splitext(page)[1] * ".expected", String))
            if startswith(expected, "Body::")
                # @code_warntype の診断から教材で読む行だけを取り出す。強調時の大文字表記は環境に依存する。
                body = only(filter(line -> startswith(line, "Body::"), split(actual, '\n')))
                @test lowercase(body) == lowercase(expected)
            else
                @test strip(actual) == expected
            end
            isnothing(after_page) || after_page(page)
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
            # 受講者が保存するCSVを使い、観測値とモデルの予測から条件差を確かめる。
            for file in ("rt_data.csv", "participants.csv", "gamm-grid.csv",
                         "gaze-pupil.csv", "visual-world.csv", "pupil-gamm.csv")
                cp(joinpath(@__DIR__, "..", "public", "data", file), file)
            end
            @testset "コード修正の配布例と登録解" begin
                # 問題ごとに独立して実行し、別の問題で読み込んだ変数や関数に依存させない。
                repairs = filter(f -> startswith(f, "repair-") && endswith(f, ".jl"), readdir())
                @test !isempty(repairs)
                for file in repairs
                    @testset "$file" begin
                        scope = Module(gensym(:repair))
                        @test example_output(scope, file) == read(splitext(file)[1] * ".expected", String)
                    end
                end
            end
            @testset "tidyverseとJuliaの表操作・コードレビュー" begin
                tidy = Module(:Tidy)
                review = Module(:Review)
                check_chapter(tidy, "tidy")
                check_chapter(review, "review")
                @test Core.eval(tidy, :(means == summary_ms))
                @test Core.eval(review, :(b.m == condition_means.avg_ms))
                @test Core.eval(review, :(means == $(Core.eval(tidy, :means))))
                Core.eval(tidy, :(CSV.write("tidy-julia.csv", by_person)))
                rscript = Sys.which("Rscript")
                if !isnothing(rscript)
                    verify = """
                        pkgs <- c("readr", "dplyr", "tidyr")
                        if (!all(vapply(pkgs, requireNamespace, logical(1), quietly = TRUE))) {
                          message("Rの表操作はreadr、dplyr、tidyrが揃う場合に実行します")
                          quit(status = 0)
                        }
                        for (i in 1:4) source(sprintf("tidy-%03d.R", i))
                        other <- read.csv("tidy-julia.csv")
                        stopifnot(nrow(trials) == 12, nrow(correct_trials) == 10,
                                  nrow(means) == 6, nrow(by_person) == 3,
                                  isTRUE(all.equal(as.data.frame(by_person), other)))
                        """
                    @test success(`$rscript --vanilla -e $verify`)
                end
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
                @test diff(combine(groupby(correct_trials, :cond), :rt => mean => :avg).avg) ≈ [79.98]
                @test paired.id == ["P01", "P02", "P03"]
                @test gaps ≈ [55.05, 80.65, 104.55]
                @test mean(gaps) ≈ (55.05 + 80.65 + 104.55) / 3
            end)

            @testset "型安定性とJIT" begin
                types = Module(:TypeLesson)
                Core.eval(types, :(using Test, InteractiveUtils))
                check_chapter(types, "types")
                Core.eval(types, quote
                    @test (@which gap(540, 500)) === (@which gap(540.0, 500.0))
                    @test (@inferred gap(490.0, 500.0)) === -10.0
                    @test (@inferred gap(490, 500)) === -10
                    late_float(d) = d > 0 ? d : 0.0
                    for d in (40, 0, -10, 40.0, 0.0, -10.0)
                        @test typeof(late(d)) == (d > 0 ? typeof(d) : Int)
                        @test typeof(late_float(d)) == (d > 0 ? typeof(d) : Float64)
                        @test (@inferred delay(d)) === max(d, zero(d))
                        @test late(d) == late_float(d) == delay(d)
                    end
                end)
                totals = Module(:InitialTotal)
                check_chapter(totals, "m01")
                @test Core.eval(totals, :(unstable_weighted_sum([0]) === 0))
                @test Core.eval(totals, :(unstable_weighted_sum([0, 2]) === 1.0))
                rscript = Sys.which("Rscript")
                if !isnothing(rscript)
                    lines = readlines(`$rscript --vanilla types-002.R`)
                    @test lines == ["[1] 40", "[1] 0", "[1] \"double\"", "[1] \"double\"", "[1] \"integer\""]
                end
            end

            @testset "多重ディスパッチ" begin
                lesson = Module(:DispatchLesson)
                Core.eval(lesson, :(using Test, InteractiveUtils))
                check_chapter(lesson, "dispatch"; after_page = page -> begin
                    if page == "dispatch-002.jl"
                        Core.eval(lesson, quote
                            @test gap(540.5, 500) == 40.5
                            @test gap(520, [500, 530]) == [20, -10]
                            @test_throws MethodError gap([510, 540], [500, 550])
                            @test (@which gap(540, [500, 550])) === which(gap, (Real, AbstractVector))
                        end)
                    end
                end)
                Core.eval(lesson, quote
                    @test gap([540], [500]) == [40]
                    @test gap(x, y) == gap.(x, y) == [10, -10]
                    @test_throws DimensionMismatch gap(x, [500])
                    @test gap.(x, [500]) == [10, 40]
                end)
                rscript = Sys.which("Rscript")
                if !isnothing(rscript)
                    verify = """
                    source("dispatch-002.R")
                    stopifnot(identical(gap(c(510, 540), 500), c(10, 40)),
                              identical(gap(540, c(500, 550)), c(40, -10)),
                              identical(source("dispatch-005.R")\$value, c(10, -10)))
                    """
                    @test success(`$rscript --vanilla -e $verify`)
                end
            end

            @testset "forループとドット記法" begin
                loops = Module(:LoopLesson)
                check_chapter(loops, "loops")
                Core.eval(loops, :(using Test))
                Core.eval(loops, quote
                    data = repeat(rt, 10_000)
                    @test seconds_loop(data) == seconds_dot(data) == data ./ 1000
                    @test seconds_loop([500, 520]) == [0.5, 0.52]
                    @test rt == [512.5, 498.2, 634.8, 402.1, 550.4]
                    @test sort(rt) == sort(other)
                    @test longest_run([510, 520, 500, 530], 500) == 2
                    @test longest_run(rt, 600) == 1
                    @test longest_run([500, 500], 500) == 0
                    @test longest_run([400, 501, 502], 500) == 2
                    @test longest_run(Float64[], 500) == 0
                end)
                rscript = Sys.which("Rscript")
                if !isnothing(rscript)
                    verify = """
                    for (p in c(1, 2, 3, 4, 6)) source(sprintf("loops-%03d.R", p))
                    stopifnot(identical(seconds_loop(rt), seconds_dot(rt)),
                              identical(seconds_loop(rt), rt / 1000), rt[1] == 512.5,
                              sum(rt > 500) == 3, sum(other > 500) == 3,
                              longest_run(rt, 500) == 1, longest_run(other, 500) == 3,
                              longest_run(c(510, 520, 500, 530), 500) == 2)
                    """
                    @test success(`$rscript --vanilla -e $verify`)
                end
            end

            @testset "配列の共有とコピー" begin
                arrays = Module(:ArrayCopyLesson)
                check_chapter(arrays, "arrays")
                Core.eval(arrays, :(using Test))
                Core.eval(arrays, quote
                    @test df.rt == CSV.read("rt_data.csv", DataFrame).rt
                    @test seconds == df.rt ./ 1000
                    @test df.rt === df[!, :rt]
                    @test df.rt !== df[:, :rt]
                end)
                rscript = Sys.which("Rscript")
                if !isnothing(rscript)
                    for (file, expected) in [("arrays-002.R", [500, 512.5, 519.6]),
                                             ("arrays-007.R", [512.5, 0.5125])]
                        lines = readlines(`$rscript --vanilla $file`)
                        @test [parse(Float64, chopprefix(line, "[1] ")) for line in lines] ≈ expected
                    end
                end
            end

            @testset "初回と繰り返しの計測" begin
                # 秒数やコンパイル割合は環境によって変わる。戻り値と入力の型を確認する。
                session = Module(:TimingLesson)
                first_mean, second_mean = redirect_stdout(devnull) do
                    first = Base.include(session, abspath("jit-002.jl"))
                    second = Base.include(session, abspath("jit-003.jl"))
                    (first, second)
                end
                @test first_mean ≈ 519.6
                @test second_mean ≈ 520.0
                @test Core.eval(session, :(typeof(rt) == typeof(decimal) != typeof(whole)))
                @test Core.eval(session, :(decimal == whole && mean_rt(decimal) == mean_rt(whole)))
                rscript = Sys.which("Rscript")
                if !isnothing(rscript)
                    verify = "source('jit-002.R'); stopifnot(isTRUE(all.equal(avg, 519.6)))"
                    @test success(`$rscript --vanilla -e $verify`)
                end
            end

            @testset "反応時間の研究実習" begin
                check_chapter(Module(:ReactionStudy), "study")
                check_chapter(Module(:Paired), "paired")
                rscript = Sys.which("Rscript")
                if isnothing(rscript)
                    @info "Rscript がないため、実習のRコードの照合を省略します"
                else
                    r_output = read(`$rscript --vanilla study-001.R`, String)
                    @test strip(replace(r_output, "\r\n" => "\n")) == read("study-001.expected", String)
                    for rule in ("correct", "all")
                        file = "paired-$rule.R"
                        actual = read(`$rscript --vanilla $file`, String)
                        # Rは同じベクトルの数値を右寄せするので空白の数だけ無視する。
                        @test split(actual) == split(read(file * ".expected", String))
                    end
                end
            end

            for chapter in ("l17", "l19", "testing", "regression", "logistic", "coding", "centering", "mixed")
                # 章ごとに分け、別の章の変数や using に依存させない。
                chapter_scope = Module(gensym(Symbol(chapter)))
                check_chapter(chapter_scope, chapter)
                if chapter == "logistic"
                    @test Core.eval(chapter_scope, :(length(correct))) == 800
                    @test Core.eval(chapter_scope, :(count(correct))) == 339
                end
            end

            @testset "Rの符号化・個人平均・標準化・逆リンク" begin
                rscript = Sys.which("Rscript")
                if !isnothing(rscript)
                    verify = """
                        source("coding-002.R")
                        stopifnot(isTRUE(all.equal(unname(coef(fit_sum)), c(510, -20))))
                        stopifnot(all(codes == c(1, 1, -1, -1)),
                                  abs(coef(fit_sum)[2] * (codes[3] - codes[1]) - 40) < 1e-8)
                        source("centering-002.R")
                        stopifnot(all(x - between == c(-1, 1, -2, 0, 2)))
                        source("centering-003.R")
                        stopifnot(isTRUE(all.equal(as.numeric(z_new), 3 / sqrt(10))))
                        source("centering-004.R")
                        stopifnot(stress[day] - mean(stress) == 1, stress[day] - expected_today == -1)
                        source("predictions-003.R")
                        stopifnot(all(round(p_zero, 3) == c(0.383, 0.663)))
                        """
                    @test success(`$rscript --vanilla -e $verify`)
                end
            end

            @testset "交互作用の確率差と結果表" begin
                report = Module(:InteractionReport)
                check_chapter(report, "interaction")
                Core.eval(report, :(using Test))
                Core.eval(report, quote
                    @test p ≈ [0.1, 0.25, 0.5, 0.75]
                    @test exp.(coef(fit)) ≈ [1 / 9, 3, 9, 1]
                    saved = CSV.read("interaction-report.csv", DataFrame)
                    @test saved.comparison == ["few", "many", "many_minus_few", "weighted"]
                    @test saved.estimate_pp ≈ [15, 25, 10, 17]
                    @test saved.lower_pp[3] < 0 < saved.upper_pp[3]
                    @test all(ismissing, saved.share_few[1:3]) && saved.share_few[4] == 0.8
                    @test interval(few - many) ≈ -interval(many - few)[[1, 3, 2]]
                    @test standardized ≈ [0.18, 0.35]
                    @test 100 * only(diff(standardized)) ≈ saved.estimate_pp[4]
                    @test 100 * only(diff(at_mean)) ≈ 19.3858 atol = 1e-4
                    # 同じ推定値を使う4予測の共分散をデルタ法で求め、独立4群の式と照合する。
                    jacobian = (p .* (1 .- p)) .* modelmatrix(fit)
                    cov_p = jacobian * vcov(fit) * jacobian'
                    for w in (few, many, many - few, weights)
                        margin = 1.96 * 100 * sqrt(w' * cov_p * w)
                        @test margin ≈ interval(w)[3] - interval(w)[1] atol = 1e-4
                    end
                end)
                rscript = Sys.which("Rscript")
                if !isnothing(rscript)
                    verify = """
                        source("interaction-002.R")
                        if (requireNamespace("marginaleffects", quietly = TRUE)) {
                            source("interaction-003.R")
                            stopifnot(max(abs(cmp\$estimate - c(.15, .25))) < 1e-6)
                        }
                        source("interaction-004.R")
                        source("interaction-005.R")
                        stopifnot(max(abs(standardized - c(.18, .35))) < 1e-6,
                                  abs(100 * diff(at_mean) - 19.3858) < 1e-4)
                        saved <- read.csv("interaction-report.csv")
                        r <- t(vapply(list(few, many, many - few, weights), interval, numeric(3)))
                        stopifnot(max(abs(r - as.matrix(saved[, 2:4]))) < 1e-6)
                        """
                    @test success(`$rscript --vanilla -e $verify`)
                end
            end

            @testset "視線と瞳孔径の実習" begin
                for (num, id) in enumerate(["eye-samples", "reading-times", "visual-world",
                                             "pupil-baseline", "pupil-gamm"])
                    key = "eye$(num + 24)"
                    scope = Module(gensym(:Eyes))
                    check_chapter(scope, key)
                    expected = join([strip(read("$key-00$i.expected", String)) for i in 1:3], "\n")
                    @test example_output(Module(gensym(:EyesFile)), "download-$id.jl") == expected
                    if id == "pupil-baseline"
                        # 新しく定義した関数と変数は、実習を実行したモジュールで検査する。
                        Core.eval(scope, :(using Test))
                        Core.eval(scope, quote
                            trial = copy(first(events))
                            @test baseline(trial) ≈ 3.2
                            @test ismissing(baseline(trial[2:end, :]))
                            trial.time_ms[1] = -175
                            @test ismissing(baseline(trial))
                            trial.time_ms[1] = -200
                            trial.pupil_mm[1] = missing
                            @test ismissing(baseline(trial))
                        end)
                    end
                end
                rscript = Sys.which("Rscript")
                if !isnothing(rscript)
                    verify = """
                        source("download-eye-samples.R")
                        stopifnot(nrow(b)==10, sum(complete.cases(b))==8, mean(b\$target)==.6)
                        source("download-reading-times.R")
                        stopifnot(identical(which(ok), c(1L,3L)), mean(tfd[ok] - gd[ok])==50)
                        source("download-pupil-baseline.R")
                        stopifnot(max(abs(sapply(events, baseline) - c(3.2,3.5))) < 1e-9)
                        if (requireNamespace("mgcv", quietly=TRUE)) {
                          for (id in c("visual-world", "pupil-gamm")) {
                            source(paste0("download-", id, ".R"))
                            saved <- read.csv(paste0(id, ".csv"))
                            refit <- read.csv(paste0(id, "-refit.csv"))
                            tol <- if (id == "visual-world") .01 else .0001
                            stopifnot(identical(names(saved), names(refit)),
                                      identical(saved\$ms, refit\$ms),
                                      max(abs(as.matrix(saved - refit))) < tol)
                          }
                          stopifnot(sum(d\$first)==128, all(diff(d\$ms)[j-1]==50),
                                    abs(lag1(fit\$std.rsd)) < .1, all(g\$se > 0))
                        }
                        """
                    @test success(`$rscript --vanilla -e $verify`)
                end
            end

            @testset "GAMMの予測と2時点の条件差" begin
                curves = Module(:GammCurves)
                check_chapter(curves, "gamm")
                Core.eval(curves, :(using Test))
                Core.eval(curves, quote
                    @test smooth_means(g.raw_a, 0)[1] ≈ g.raw_a
                    @test smooth_means(2.0 .* g.trial, 100)[1] ≈ 2.0 .* g.trial
                    @test all(v .> 0)
                    @test v[5] ≈ g.cov_5[5]
                    @test Base.include(@__MODULE__, abspath("lookup-gamm-gap.jl")) == [-38.4, -2.4]
                end)
                expected = join([strip(read("gamm-00$i.expected", String)) for i in 2:7], "\n")
                @test example_output(Module(:GammDownload), "download-gamm-curves.jl") == expected
                rscript = Sys.which("Rscript")
                if !isnothing(rscript)
                    verify = """
                        if (!requireNamespace("mgcv", quietly = TRUE)) {
                          message("GAMMの再推定はmgcvがある場合に実行します")
                          quit(status = 0)
                        }
                        saved <- read.csv("gamm-grid.csv")
                        source("download-gamm-curves.R")
                        computed <- read.csv("gamm-grid.csv")
                        stopifnot(fit\$converged, nrow(d) == 2400, all(table(d\$id, d\$cond) == 30),
                                  identical(names(saved), names(computed)),
                                  max(abs(as.matrix(saved - computed))) < 0.01)
                        # 条件別の設計行を直接引き、共分散を分解したJulia用CSVと全試行で照合する。
                        grid <- expand.grid(trial = 1:60, cond = c("A","B"), id = levels(d\$id)[1])
                        grid\$z <- ifelse(grid\$cond == "B", .5, -.5)
                        X <- predict(fit, grid, type = "lpmatrix")
                        X[, grepl("^s[(]id[)]", colnames(X))] <- 0
                        D <- X[61:120, ] - X[1:60, ]
                        V <- D %*% vcov(fit, unconditional = TRUE) %*% t(D)
                        stopifnot(max(abs(D %*% coef(fit) - (g\$b - g\$a))) < 1e-7,
                                  max(abs(diag(V) - (g\$var_a + g\$var_b - 2*g\$cov_ab))) < 1e-7,
                                  max(abs(V[,5] - g\$cov_5)) < 1e-7)
                        """
                    @test success(`$rscript --vanilla -e $verify`)
                end
            end

            @testset "GLMMの実習と予測図" begin
                cp(joinpath(@__DIR__, "..", "public", "data", "glmm-probabilities.jl"), "glmm-probabilities.jl")
                lesson = Module(:Predictions)
                Core.eval(lesson, :(include(path) = Base.include(@__MODULE__, path)))
                check_chapter(lesson, "predictions")
                @test occursin("<svg", read("glmm-intervals.svg", String))
                # 推定の微小な環境差を許しつつ、全参加者・全項目・全符号化を照合する。
                actual = [parse.(Float64, split(line)) for line in readlines("glmm-figure.txt")]
                Core.eval(lesson, :(using Test))
                Core.eval(lesson, quote
                    codes = [(0, 1), (-0.5, 0.5), (-1, 1)]
                    expected = Vector{Float64}[]
                    for (j, obs) in enumerate(binary_df.condition), (a, b) in codes
                        slope = binary_beta[2] / (b - a)
                        intercept = binary_beta[1] - slope * a
                        push!(expected, [prob[2j-1:2j]; p; avg; obs; slope; intercept])
                    end
                    @test round(100 * max_fitted_gap, digits = 2) == 0.23
                    @test s1_zero ≈ logistic_glmm.(s1)
                    @test all(min.(s1_zero, 0.5) .< s1_avg .< max.(s1_zero, 0.5))
                    @test length(expected) == 3840
                    @test isapprox(reduce(vcat, $actual), reduce(vcat, expected); atol = 1e-5, rtol = 0,
                                   norm = v -> maximum(abs, v))
                end)
            end

            @testset "逆引きの表操作" begin
                lookups = Module(:Lookups)
                Core.eval(lookups, :(using Test, CSV, DataFrames, Statistics, CategoricalArrays))
                Core.eval(lookups, quote
                    df = trials = CSV.read("rt_data.csv", DataFrame)
                    info = CSV.read("participants.csv", DataFrame)[2:3, :]
                    tables = [df[1:4, :], df[5:8, :]]
                    run_card(id) = Base.include(@__MODULE__, abspath("lookup-" * id * ".jl"))
                    @test sort(run_card("tidy-pipeline"), :cond).avg_ms ≈ [508.46, 588.44]
                    @test run_card("filter-subset") == df[df.cond .== "cong", [:id, :rt]]
                    @test run_card("mutate-transform").log_rt ≈ log.(df.rt)
                    @test run_card("groupby-combine").n == [6, 6]
                    @test run_card("rename-column").rt_ms == df.rt
                    @test run_card("arrange-rows").rt[1] == 601.3
                    @test run_card("count-rows").n == fill(2, 6)
                    @test nrow(run_card("distinct-keys")) == 6
                    @test run_card("anti-join").id == fill("P01", 4)
                    @test run_card("unite-keys").label[1] == "P01_cong"
                    @test all(run_card("detect-label"))
                    @test run_card("map-numeric") ≈ [mean(df.rt[1:4]), mean(df.rt[5:8])]
                    @test String.(levels(run_card("factor-order"))) == ["incong", "cong"]
                    df = DataFrame(rt = [1, missing, 3], age = [missing, 24, 26])
                    @test run_card("drop-na").rt == [1, 3]
                    df = DataFrame(id = [1, 2], pre = [1, 3], post = [2, 4])
                    @test run_card("across-means") == DataFrame(pre = 2.0, post = 3.0)
                    @test run_card("pivot-longer-wider") == df
                end)
            end

            @testset "ファイル形式・記述統計・モデルの逆引き" begin
                research = Module(:ResearchCards)
                Core.eval(research, :(using Test, DataFrames, CSV, Statistics, GLM, XLSX, ReadStatTables))
                Core.eval(research, quote
                    card(id) = Base.include(@__MODULE__, abspath("lookup-" * id * ".jl"))
                    source = DataFrame(id = ["001", "002"], rt = [500.0, 530.0])
                    XLSX.writetable("trials.xlsx", source; sheetname = "trials")
                    df = DataFrame()
                    card("read-excel")
                    @test df == source
                    card("write-excel")
                    @test DataFrame(XLSX.readtable("summary.xlsx", "summary")) == source
                    writestat("survey.sav", source)
                    df = DataFrame()
                    card("read-spss")
                    @test df == source
                    df = DataFrame("RT ms" => [2, missing])
                    @test card("clean-names") == ["rt_ms"]
                    @test card("skim-missing").complete_rate == [0.5]
                    @test card("parse-dates") == 2
                    @test card("summary-stats") == (n=3, avg=510.0, sd=30.0)
                    @test card("paired-effect") ≈ 2.5
                    @test card("parallel-map") == [505, 540]
                    df = DataFrame(x = 1:6, z = [2,4,1,5,4,3], rt = [490,510,505,515,530,540],
                        condition = [0,0,0,1,1,1], cond = ["A","A","A","B","B","B"],
                        response = [1,0,0,1,0,1])
                    @test card("check-vif") ≈ 1 / (1 - r2(lm(@formula(x ~ z), df)))
                    @test card("contrast-diff").estimate ≈ mean(df.rt[4:6]) - mean(df.rt[1:3])
                    @test sort(card("group-summary"), :cond).avg_ms ≈ [mean(df.rt[1:3]), mean(df.rt[4:6])]
                    model = glm(@formula(response ~ x), df, Bernoulli(), LogitLink())
                    @test all(0 .< card("ggeffects-grid").probability .< 1)
                    m1, m2 = lm(@formula(rt ~ x), df), lm(@formula(rt ~ x + z), df)
                    card("side-by-side")
                    card("word-table")
                    @test CSV.read("summary.csv", DataFrame) == df
                    CSV.write("residuals.csv", DataFrame(u = [0., 0.25, 0.5, 0.75, 1.]))
                    @test card("simulation-residuals") == [0.25, 0.5, 0.75]
                    card("rmarkdown-quarto-tables")
                    @test occursin("<table", read("table.html", String))
                    @test all(isfinite, card("sklearn-mlj-cv"))
                end)
            end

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
        # 本文・反応時間実習だけを編集したときは、独立したレシピの実行を省く。
        ARGS == ["--chapters"] && return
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
            check_recipe(11, quote
                @test people.incong .- people.cong ≈ [55.05, 80.65, 104.55]
            end)
            check_recipe(12, quote
                @test avg_ms ≈ 80.0833333333
                @test [lo, hi] ≈ [18.5888400307, 141.577826636]
            end)
            check_recipe(13, quote
                @test people.id == everyone.id
                @test everyone.cong .- people.cong ≈ [0.0, 0.0, 12.75]
                @test everyone.incong .- people.incong ≈ [20.45, 0.0, 0.0]
            end)
            check_recipe(14, quote
                @test grid.p ≈ predict(model, grid)
                @test all(0 .<= grid.low .<= grid.p .<= grid.high .<= 1)
                @test issorted(grid.p)
            end)
            for stem in ("paired_lines", "difference_ci", "shared_panels", "probability_band", "fig1_publication")
                @test startswith(read(stem * ".pdf", String), "%PDF-")
                @test read(stem * ".png")[1:8] == [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]
                if stem != "fig1_publication"
                    @test filesize(stem * ".csv") > 0
                end
            end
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
