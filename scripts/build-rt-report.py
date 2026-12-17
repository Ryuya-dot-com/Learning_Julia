"""反応時間の配布用HTMLとZIPを検査する。--build のときだけ配布物を更新する。"""
import argparse
from html.parser import HTMLParser
from pathlib import Path
import re
import subprocess
from tempfile import TemporaryDirectory
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "examples/rt-report"
PUBLIC = ROOT / "public/templates"
HTML = PUBLIC / "rt-report.html"
ARCHIVE = PUBLIC / "rt-report.zip"
FILES = {name: SOURCE / name for name in ("README.md", "report.qmd", "Project.toml", "Manifest.toml")}
FILES["rt_data.csv"] = ROOT / "public/data/rt_data.csv"


class Resources(HTMLParser):
    def __init__(self):
        super().__init__()
        self.plots = []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        url = attrs.get("src")
        if tag == "link" and attrs.get("rel") == "stylesheet":
            url = attrs.get("href")
        if url and not url.startswith("data:"):
            raise ValueError(f"HTMLの外部参照を確認してください。{url[:100]}")
        if tag == "img" and url and url.startswith("data:image/png"):
            if not attrs.get("alt"):
                raise ValueError("図の代替テキストがありません")
            self.plots.append(url)


def check_html(data, correct_only):
    html = data.decode("utf-8")
    if any(s in html for s in ("Precompiling", "LoadError:", "/Users/", "/private/", "/home/", "file:///")):
        raise ValueError("出力に実行ログやローカルのパスが含まれています")
    resources = Resources()
    resources.feed(html)
    if len(resources.plots) != 1 or html.count("<details") != 4:
        raise ValueError("埋め込んだ図と折りたたみコードを確認してください")
    if correct_only:
        trials, gaps = "10試行（正解のみ）", ["55.05", "80.65", "104.55", "80.08"]
    else:
        trials, gaps = "12試行（全試行）", ["75.50", "80.65", "91.80", "82.65"]
    plain = re.sub(r"<[^>]+>", "", html.split("<main", 1)[-1])
    if f"参加者3人の全12試行中、{trials}" not in plain or f"平均で {gaps[-1]}ミリ秒" not in plain:
        raise ValueError(f"本文の人数、試行数、平均差を確認してください。{trials}")
    cells = [re.sub(r"<[^>]+>", "", s).strip() for s in re.findall(r"<td\b[^>]*>(.*?)</td>", html, re.S)]
    if cells[::4] != ["P01", "P02", "P03", "平均"] or cells[3::4] != gaps:
        raise ValueError(f"表の参加者と条件差を確認してください。{cells}")
    print(f"{trials}　3人の平均差 {gaps[-1]} ミリ秒")
    return resources.plots[0]


def check_archive():
    expected = {**FILES, "report.html": HTML}
    with ZipFile(ARCHIVE) as archive:
        if sorted(archive.namelist()) != sorted("rt-report/" + name for name in expected):
            raise ValueError("ZIPのファイル一覧が異なります")
        for name, path in expected.items():
            if archive.read("rt-report/" + name) != path.read_bytes():
                raise ValueError(f"原本とZIPが異なります。{name}")
    check_html(HTML.read_bytes(), True)


def render(folder, build):
    for name, path in FILES.items():
        (folder / name).write_bytes(path.read_bytes())
    subprocess.run(["julia", "--startup-file=no", "--project=.", "-e", "using Pkg; Pkg.instantiate()"],
                   cwd=folder, check=True)
    command = ["quarto", "render", "report.qmd", "--to", "html"]
    subprocess.run(command, cwd=folder, check=True)
    result = (folder / "report.html").read_bytes()
    plot = check_html(result, True)

    source = folder / "report.qmd"
    text = source.read_text(encoding="utf-8")
    if text.count("correct_only = true") != 1:
        raise ValueError("原稿の切り替え箇所を確認してください")
    source.write_text(text.replace("correct_only = true", "correct_only = false"), encoding="utf-8")
    subprocess.run(command, cwd=folder, check=True)
    if check_html((folder / "report.html").read_bytes(), False) == plot:
        raise ValueError("集計条件を変えても図が更新されていません")

    if build:
        archive = folder / "rt-report.zip"
        with ZipFile(archive, "w") as out:
            for name, path in FILES.items():
                out.writestr(ZipInfo("rt-report/" + name), path.read_bytes(), ZIP_DEFLATED)
            out.writestr(ZipInfo("rt-report/report.html"), result, ZIP_DEFLATED)
        HTML.write_bytes(result)
        ARCHIVE.write_bytes(archive.read_bytes())
        check_archive()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--build", action="store_true", help="両条件を検算し、正解のみのHTMLとZIPを更新")
    mode.add_argument("--render", action="store_true", help="配布物を検査し、一時フォルダで両条件を再実行")
    args = parser.parse_args()
    if not args.build:
        check_archive()
    if args.build or args.render:
        with TemporaryDirectory() as tmp:
            render(Path(tmp), args.build)
