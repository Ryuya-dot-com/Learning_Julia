"""配布用ZIPを原本と照合し、作業用コピーでRからJuliaを呼ぶ。"""
import argparse
from pathlib import Path
from subprocess import run
from tempfile import TemporaryDirectory
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "examples/r-to-julia"
ARCHIVE = ROOT / "public/templates/r-to-julia.zip"
FILES = {path: SOURCE / path for path in (
    "README.md", "connect.R", "run.R", "rt.jl", "Project.toml", "Manifest.toml",
)}
FILES["rt_data.csv"] = ROOT / "public/data/rt_data.csv"


def unpack(archive, folder):
    with ZipFile(archive) as package:
        if sorted(package.namelist()) != sorted("r-to-julia/" + name for name in FILES):
            raise ValueError("ZIPに含める教材を確認してください")
        for name, source in FILES.items():
            data = package.read("r-to-julia/" + name)
            if data != source.read_bytes():
                raise ValueError(f"原本とZIPが異なります。{name}")
            (folder / name).write_bytes(data)


def check_runtime(folder):
    run(["Rscript", "--vanilla", "-e", r'''
        previous <- Sys.getenv("JULIA_PROJECT", unset = NA_character_)
        source("run.R")
        stopifnot(identical(previous, Sys.getenv("JULIA_PROJECT", unset = NA_character_)))
        stopifnot(juliaCall("sum", c(1, 2, 3)) == 6)
        x <- c(10, NA_real_, 30)
        stopifnot(identical(juliaCall("identity", x), x))
        expected <- rbind(c(10, 55.05, 80.65, 104.55, 80.08),
                          c(12, 75.50, 80.65,  91.80, 82.65))
        stopifnot(identical(rownames(results), c("correct", "all")),
                  identical(colnames(results), c("n", "P01", "P02", "P03", "paired")),
                  isTRUE(all.equal(unname(round(results, 2)), expected)))
        reversed <- compare_rt(df[nrow(df):1, ], ids)
        stopifnot(isTRUE(all.equal(reversed, results["all", ])))
        incomplete <- subset(df, !(id == "P01" & cond == "cong"))
        stopifnot(inherits(try(compare_rt(incomplete, ids), silent = TRUE), "try-error"))
        stopJulia()
    '''], check=True, cwd=folder)
    for name in ("Project.toml", "Manifest.toml"):
        if (folder / name).read_bytes() != FILES[name].read_bytes():
            raise ValueError(f"実行時に設定が変化しました。{name}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--check-only", action="store_true", help="ZIPと原本を照合し、RとJuliaの起動は省く")
    mode.add_argument("--build", action="store_true", help="検査に成功したときにZIPを更新")
    args = parser.parse_args()
    with TemporaryDirectory(prefix="R Julia ") as temp:
        folder = Path(temp)
        archive = folder / "r-to-julia.zip" if args.build else ARCHIVE
        if args.build:
            with ZipFile(archive, "w") as package:
                for name, source in FILES.items():
                    package.writestr(ZipInfo("r-to-julia/" + name), source.read_bytes(), ZIP_DEFLATED)
        unpack(archive, folder)
        if not args.check_only:
            check_runtime(folder)
        if args.build:
            ARCHIVE.write_bytes(archive.read_bytes())
