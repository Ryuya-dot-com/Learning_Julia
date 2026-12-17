import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { delimiter, dirname, join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { fileURLToPath } from "node:url";
import { changedFiles, selectChanges } from "./check-changes.mjs";
import { withSnapshot } from "./check-workspace.mjs";

const file = fileURLToPath(import.meta.url);
const root = dirname(dirname(file));
const nodeMajor = readFileSync(join(root, ".node-version"), "utf8").trim();
const nodeMatches = process.versions.node.split(".")[0] === nodeMajor;
const julia = ["julia", "--startup-file=no", "--project=validation"];

const examples = [...julia, "--threads=2", "scripts/teaching-examples-test.jl"];
const specs = { flow: "learning-flow", study: "study", answers: "answers" };
const profiles = {
  bundles: [
    ["python3", "scripts/build-rt-report.py"],
    ["python3", "scripts/build-r-to-julia.py", "--check-only"],
  ],
  quick: [["npm", "test"], ["npm", "run", "build"]],
  browser: [["npm", "run", "test:e2e"], ["npm", "run", "test:p2-ui"]],
  "r-bridge": [["python3", "scripts/build-r-to-julia.py"]],
  report: [["python3", "scripts/build-rt-report.py", "--render"]],
  numeric: [
    ["julia", "--startup-file=no", "scripts/numeric-selection-test.jl"],
    [...julia, "scripts/run-numeric-checks.jl", "--public"],
  ],
  notebooks: [[...julia, "scripts/notebook-input-test.jl"]],
  chapters: [[...examples, "--chapters"]],
  examples: [examples],
};
const publicChecks = ["quick", "browser", "numeric", "notebooks", "examples"];

function expand(names) {
  const selected = new Set(names.length ? names : ["quick"]);
  if (selected.delete("release")) {
    for (const name of ["public", "bundles", "r-bridge", "report"]) selected.add(name);
  }
  if (selected.delete("public")) for (const name of publicChecks) selected.add(name);
  if (selected.has("examples")) selected.delete("chapters");
  for (const name of selected) {
    if (!Object.hasOwn(profiles, name) && !Object.hasOwn(specs, name)) {
      throw new Error(`不明な検査「${name}」。--help で一覧を確認できます。`);
    }
  }
  if (selected.has("browser")) for (const name of Object.keys(specs)) selected.delete(name);
  return selected;
}

export function plan(names, { isolated = false } = {}) {
  const selected = expand(names);
  // Playwright の対象を一度に渡し、部分検査を組み合わせてもビルドは一度。
  const files = Object.keys(specs).filter((name) => selected.has(name)).map((name) => `e2e/${specs[name]}.spec.js`);
  const steps = Object.entries(profiles).flatMap(([name, commands]) => {
    if (selected.has(name)) return commands;
    if (name === "browser" && files.length) return [["npm", "run", "test:e2e", "--", ...files]];
    return [];
  });
  if (!isolated) return steps;

  // 検査直前に依存を一度だけ用意する。ZIPの不一致やWebの失敗でJuliaの準備を待たない。
  const prepared = new Set();
  const checks = [];
  for (const step of steps) {
    const cmd = step[0];
    if (!prepared.has(cmd)) {
      if (cmd === "npm") checks.push(["npm", "ci", "--prefer-offline", "--no-audit", "--no-fund"]);
      if (cmd === "julia") {
        checks.push([...julia, "scripts/setup-validation-env.jl"]);
        if (selected.has("numeric")) {
          checks.push(["julia", "--startup-file=no", "--project=validation/categorical", "scripts/setup-categorical-validation-env.jl"]);
        }
      }
      prepared.add(cmd);
    }
    checks.push(step);
  }
  return checks;
}

function run(cwd, [command, ...args]) {
  const label = [command, ...args.map((arg) => arg === file ? "scripts/check.mjs" : arg)].join(" ");
  console.log("\n▶", label);
  // npm run から起動した npm CLI を再利用する。シェルで引数を再解釈しない。
  const cli = command === "npm" && process.env.npm_execpath;
  const env = { ...process.env, PATH: dirname(process.execPath) + delimiter + process.env.PATH };
  // 別の作業ツリーが同じポートで開いていても、そのプレビューを検査しない。
  if (args.includes("test:e2e") || args.includes("test:p2-ui")) env.CI = "1";
  if (cwd !== root) env.LEARNING_JULIA_SNAPSHOT = "1";
  const result = spawnSync(cli ? process.execPath : command, cli ? [cli, ...args] : args, {
    cwd, stdio: "inherit", env,
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    process.exitCode = result.status || 1;
    throw new Error(`${label} が失敗しました。残りの検査は未実行です。`);
  }
}

function doctor() {
  console.log(`Node.js ${process.version}（指定 ${nodeMajor}.x）`);
  const deps = ["vitest", "vite", "@playwright/test"].filter(
    (pkg) => !existsSync(join(root, "node_modules", pkg, "package.json"))
  );
  console.log(deps.length ? `作業コピーで未導入　${deps.join(", ")}` : "Web検査用の依存関係あり");
  const tools = [
    ["Python", "python3", ["-c", "import platform; print(platform.python_version())"]],
    ["Quarto", "quarto", ["--version"]],
    ["R", "Rscript", ["--vanilla", "-e", [
      'v <- tryCatch(as.character(packageVersion("JuliaConnectoR")), error = function(e) "未導入")',
      'cat(as.character(getRversion()), "/ JuliaConnectoR", v)',
    ].join("; ")]],
  ];
  for (const [name, command, args] of tools) {
    const probe = spawnSync(command, args, { cwd: root, encoding: "utf8", timeout: 10000 });
    console.log(name, probe.status === 0 ? probe.stdout.trim() : "確認できませんでした");
  }
  const result = spawnSync("julia", ["--startup-file=no", "scripts/check-julia-deps.jl"], {
    cwd: root, stdio: "inherit",
  });
  if (result.status !== 0) console.log("Juliaの環境を確認できませんでした（数値検査は1.12を使用）");
  if (!nodeMatches || deps.length) console.log("差分を一時環境で検査するには npm run check -- changed --isolated");
}

function main(args) {
  if (args.includes("--help")) {
    console.log("npm run check -- [対象...] [--plan] [--isolated]");
    console.log("対象　changed [--since <基準>] / quick / flow / study / answers / browser / bundles / chapters / examples / report / r-bridge / notebooks / numeric / public / release");
    console.log("changed は基準（既定 HEAD）と作業ツリーの差分から選択。public は公開条件、release は実習を含む一式。公開操作は行いません。");
    console.log("既定の quick は Vitest と本番ビルド。複数指定可。環境の確認は npm run check -- doctor");
    return;
  }
  if (args.length === 1 && args[0] === "doctor") return doctor();
  const { positionals, values } = parseArgs({
    args, allowPositionals: true,
    options: {
      isolated: { type: "boolean" },
      plan: { type: "boolean" },
      since: { type: "string" },
    },
  });
  const isolated = values.isolated;
  const changed = positionals.includes("changed");
  const since = values.since ?? "HEAD";
  if (values.since !== undefined && (!changed || !since || since.startsWith("-"))) {
    throw new Error("比較元は changed --since HEAD~1 のように指定してください。");
  }
  const names = positionals.filter((name) => name !== "changed");
  if (changed) {
    const files = changedFiles(root, since);
    const selection = selectChanges(files);
    console.log(`差分 ${files.length} 件（${since} から作業ツリーまで）`);
    if (files.length) console.log("差分から選んだ検査　" + [...expand(selection.names)].join(" "));
    for (const note of selection.notes) console.log("  " + note);
    names.push(...selection.names);
    if (!names.length) {
      console.log("差分がないため検査は未実行です。直近のコミットを含めるには changed --since HEAD~1 を指定してください。");
      return;
    }
  }
  const steps = plan(names, { isolated });
  const needsNode = steps.some((step) => step[0] === "npm" || step.includes("scripts/teaching-examples-test.jl"));
  if (values.plan) {
    if (isolated) console.log("Gitの作業ツリーを一時ディレクトリへコピー");
    if (isolated && needsNode && !nodeMatches) console.log(`npm exec で Node.js ${nodeMajor} を使用`);
    for (const cmd of steps) console.log(cmd.join(" "));
    return;
  }
  if (needsNode && !nodeMatches) {
    if (!isolated || process.env.LEARNING_JULIA_NODE_RETRY) {
      throw new Error(`Node.js ${nodeMajor} が必要です。現在は ${process.version} です。--isolated も利用できます。`);
    }
    process.env.LEARNING_JULIA_NODE_RETRY = "1";
    return run(root, ["npm", "exec", "--yes", "--package=node@" + nodeMajor, "--", "node", file, ...names, "--isolated"]);
  }
  const execute = (cwd) => {
    for (const cmd of steps) run(cwd, cmd);
    console.log(`\n完了　${steps.length} コマンド`);
  };
  if (isolated) withSnapshot(root, execute);
  else execute(root);
}

if (process.argv[1] && resolve(process.argv[1]) === file) {
  try {
    main(process.argv.slice(2));
  } catch (error) {
    console.error(error.message);
    process.exitCode ||= 1;
  }
}
