import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, lstatSync, mkdirSync, mkdtempSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, isAbsolute, join, relative, sep } from "node:path";

// Git の作業ツリーを読む。削除済みのファイル、検査に使わないルート直下の資料、依存・出力を混ぜない。
const inputs = [
  ".github/workflows", ".github/dependabot.yml", ".gitattributes", ".gitignore", ".node-version",
  "README.md", "CONTRIBUTING.md", "index.html", "package.json", "package-lock.json",
  "vite.config.js", "playwright*.js", "src", "scripts", "public", "e2e", "e2e-research",
  "validation", "examples/reproducible-study",
  "examples/rt-report/README.md", "examples/rt-report/report.qmd",
  "examples/rt-report/Project.toml", "examples/rt-report/Manifest.toml",
  "examples/r-to-julia/README.md", "examples/r-to-julia/Project.toml", "examples/r-to-julia/Manifest.toml",
  "examples/r-to-julia/connect.R", "examples/r-to-julia/run.R", "examples/r-to-julia/rt.jl",
];

export function withSnapshot(root, run) {
  const source = realpathSync(root);
  const files = execFileSync("git", [
    "ls-files", "-z", "--cached", "--others", "--exclude-standard", "--", ...inputs,
  ], { cwd: source, encoding: "utf8" }).split("\0").filter(Boolean);

  const workspace = mkdtempSync(join(tmpdir(), "learning-julia-"));
  try {
    for (const name of files) {
      if (/(^|\/)(\.env(\..*)?|\.npmrc|node_modules)(\/|$)/.test(name)) continue;
      if (name.startsWith("examples/reproducible-study/data/raw/") && name !== "examples/reproducible-study/data/raw/README.md") continue;
      const file = join(source, name);
      if (!existsSync(file)) continue;
      const path = relative(source, realpathSync(file));
      if (isAbsolute(path) || path === ".." || path.startsWith(".." + sep) || !lstatSync(file).isFile()) {
        throw new Error(`検査用コピーには通常ファイルを指定してください。${name}`);
      }
      const dest = join(workspace, name);
      mkdirSync(dirname(dest), { recursive: true });
      copyFileSync(file, dest);
    }
    return run(workspace);
  } finally {
    // この呼び出しが新規作成した一時ディレクトリだけを破棄する。
    rmSync(workspace, { recursive: true, force: true, maxRetries: 3 });
  }
}
