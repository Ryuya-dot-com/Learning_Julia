# このフォルダを作業ディレクトリにして、新しいRセッションで実行します。
if (!requireNamespace("JuliaConnectoR", quietly = TRUE)) {
  stop('先にRで install.packages("JuliaConnectoR") を実行してください。')
}
library(JuliaConnectoR)

connect_rt <- function() {
  if (!all(file.exists(c("Project.toml", "Manifest.toml", "rt.jl")))) {
    stop("rt.jl と設定ファイルが並ぶフォルダで実行してください。")
  }
  # Juliaで必要なパッケージを、配布した設定から用意します。
  bin <- Sys.getenv("JULIA_BINDIR")
  julia <- if (nzchar(bin)) file.path(bin, "julia") else Sys.which("julia")
  if (!nzchar(julia)) stop("Juliaが見つかりません。Rから見えるJULIA_BINDIRを確認してください。")
  status <- system2(julia, c("--startup-file=no", "--project=.", "-e",
                             shQuote("using Pkg; Pkg.instantiate()")))
  if (status != 0) stop("Juliaのパッケージを準備できませんでした。")

  # 接続時だけ実習用の環境を指定し、Rの環境変数を元に戻します。
  previous <- Sys.getenv("JULIA_PROJECT", unset = NA_character_)
  on.exit(if (is.na(previous)) Sys.unsetenv("JULIA_PROJECT") else Sys.setenv(JULIA_PROJECT = previous))
  Sys.setenv(JULIA_PROJECT = normalizePath("."))
  if (!juliaSetupOk()) stop("Juliaに接続できませんでした。")
  active <- juliaEval("Base.active_project()")
  if (!identical(normalizePath(active), normalizePath("Project.toml"))) {
    stop("別のJulia環境に接続しています。新しいRセッションでやり直してください。")
  }
}

connect_rt()
