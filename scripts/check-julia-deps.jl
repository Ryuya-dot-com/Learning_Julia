# 環境ごとに直接依存のソースを探す。インストール、外部パッケージの読み込みは行わない。
using TOML

println("Julia ", VERSION, "（検証用 1.12）")
for project in ("validation", "validation/categorical")
    path = joinpath(@__DIR__, "..", project)
    deps = keys(TOML.parsefile(joinpath(path, "Project.toml"))["deps"])
    # 個人の既定環境に偶然入っているパッケージで不足を見逃さない。
    empty!(LOAD_PATH)
    push!(LOAD_PATH, path, "@stdlib")
    unavailable = filter(name -> isnothing(Base.find_package(name)), sort(collect(deps)))
    if isempty(unavailable)
        println(project, "　直接依存 $(length(deps)) 件を確認")
    else
        println(project, "　不足　", join(unavailable, ", "))
        target = project == "validation" ? "examples" : "numeric"
        println("依存関係を準備して検査するには npm run check -- $target --isolated")
    end
end
