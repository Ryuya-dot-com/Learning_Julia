import { execFileSync } from "node:child_process";
import { LESSON_CATALOG } from "../src/data/lessons/catalog.js";
import { chapters } from "./teaching-chapters.mjs";

// 比較先は常にディスク上の内容。移動前の場所も判定に使う。
export function changedFiles(root, since = "HEAD") {
  const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8" });
  let base;
  try {
    base = git("rev-parse", "--verify", "--quiet", "--end-of-options", since + "^{commit}").trim();
  } catch (error) {
    if (error.status !== 1) throw error;
    throw new Error(`比較元のコミット「${since}」が見つかりません。git log --oneline で確認してください。`);
  }
  const tracked = git("diff", "--no-renames", "--name-only", "-z", base, "--");
  const added = git("ls-files", "--others", "--exclude-standard", "-z");
  return [...new Set((tracked + added).split("\0").filter(Boolean))];
}

const lessons = new Map(LESSON_CATALOG.map(({ path, id }) => ["src/data/lessons/" + path, id]));
const executed = new Set(chapters.map(([, id]) => id));
for (const { id, repairSteps } of LESSON_CATALOG) {
  if (repairSteps) executed.add(id);
}

// 一つの入力が複数の教材に届くので、該当する条件をすべて適用する。
export function selectChanges(files) {
  const checks = new Set();
  const notes = new Set();
  const add = (...names) => names.forEach((name) => checks.add(name));
  const has = (...paths) => paths.some((path) => path.endsWith("/")
    ? files.some((file) => file.startsWith(path))
    : files.includes(path));
  const matches = (pattern) => files.some((file) => pattern.test(file));
  if (files.length) add("quick");

  if (has("src/data/lessons/")) add("flow", "answers");
  for (const file of files) {
    const id = lessons.get(file);
    if (!id) continue;
    if (executed.has(id)) add("chapters");
    if (id === "r-to-julia") add("bundles", "study", "r-bridge");
    notes.add(`章の表示順と実行対象　npm run lesson -- ${id}`);
  }
  if (has("src/data/sections.js", "src/data/toolkit.js")) add("flow", "answers");
  if (has("src/search.js", "src/highlight.js", "src/data/cheats.js", "public/figures/", "e2e/learning-flow.spec.js")) add("flow");
  if (has("src/shuffle.js", "e2e/answers.spec.js")) add("answers");
  if (has("src/study/", "e2e/study.spec.js")) add("study");
  if (has("public/roadmap.html", "src/ConsoleScreen.jsx", "src/clipboard.js")) add("flow", "study");
  if (has("public/screens/", "src/data/consoleScreens.js")) {
    add("flow", "study");
    notes.add("PNGの入力と表示値は実行画面を開いて照合");
  }
  if (has("src/route.js", "src/theme.js", "index.html", "vite.config.js", "package.json", "package-lock.json", ".node-version",
          "src/research/", "e2e-research/") ||
      matches(/^src\/(?!ConsoleScreen\.)[^/]+\.(jsx|css)$|^playwright.*\.js$/)) add("browser");

  if (has("src/study/rt.js", "src/study/paired.js", "src/study/rt-study.jl", "src/study/rt-study.R",
          "public/data/", "scripts/teaching-chapters.mjs")) add("chapters");
  if (has("src/clipboard.js", "src/data/toolkit.js", "scripts/export-teaching-examples.mjs",
          "scripts/teaching-examples-test.jl")) add("examples");
  if (has("public/data/")) add("flow");
  if (has("src/data/plotRecipes.js")) add("flow", "examples");
  if (has("src/data/rPackages.js", "src/data/researchPackages.js", "src/repairs.js")) add("flow", "chapters");
  if (has("src/data/gamm.js", "src/data/eyePractice.js", "src/data/eyeTime.js")) add("flow", "chapters");
  if (has("src/data/interaction.js")) add("flow");
  if (has("src/GlmmPredictions.jsx", "src/data/glmmPredictions.js", "src/data/glmmPredictions.json",
          "scripts/build-glmm-figure.jl")) add("flow", "chapters");

  // 実習の画面だけを直した場合には、配布物の再実行は不要。
  const trials = has("public/data/rt_data.csv");
  if (trials || has("examples/rt-report/", "public/templates/rt-report.zip",
                    "public/templates/rt-report.html", "scripts/build-rt-report.py")) {
    add("bundles", "study", "report");
    notes.add("HTMLとZIPの更新が必要な場合　python3 scripts/build-rt-report.py --build");
  }
  if (trials || has("examples/r-to-julia/", "public/templates/r-to-julia.zip", "scripts/build-r-to-julia.py")) {
    add("bundles", "study", "r-bridge");
    notes.add("R連携のZIPの更新が必要な場合　python3 scripts/build-r-to-julia.py --build");
  }
  if (has("examples/reproducible-study/", "public/templates/reproducible-study-template.tar",
          "scripts/build-study-template-archive.jl")) {
    add("flow", "numeric");
    notes.add("研究用Tarの更新が必要な場合　julia --startup-file=no scripts/build-study-template-archive.jl");
  }
  if (trials || has("public/notebooks/", "scripts/notebook-input-test.jl", "scripts/run-notebook-smoke.jl") ||
      matches(/^scripts\/nb.*\.jl$/)) {
    add("notebooks", "flow");
    notes.add("Plutoでの初期実行は別途 scripts/run-notebook-smoke.jl で確認");
  }
  if (has("validation/categorical/", "scripts/numeric-selection-test.jl", "scripts/run-numeric-checks.jl",
          "scripts/p0-p1-contracts.jl", "scripts/setup-categorical-validation-env.jl") ||
      matches(/^scripts\/(?!p2-|nb-).*-check\.jl$/)) add("numeric");
  if (has("validation/Project.toml", "validation/Manifest.toml", "scripts/setup-validation-env.jl")) {
    add("numeric", "notebooks", "examples");
  }
  if (matches(/^(\.github\/workflows\/p2-|validation\/p2-|scripts\/(run-)?p2-|e2e-research\/|src\/research\/)/)) {
    notes.add("P2研究の数値検査とローカルAPIは別途 .github/workflows/p2-research.yml で確認");
  }
  if (has(".github/workflows/deploy.yml")) add("public");
  return { names: [...checks], notes: [...notes] };
}
