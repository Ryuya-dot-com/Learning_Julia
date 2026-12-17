import { describe, it, expect } from "vitest";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { changedFiles, selectChanges } from "../scripts/check-changes.mjs";
import { chapters } from "../scripts/teaching-chapters.mjs";
import { LESSON_CATALOG } from "./data/lessons/catalog.js";
import { plan } from "../scripts/check.mjs";
import { withSnapshot } from "../scripts/check-workspace.mjs";

describe("開発用の検査", () => {
  it("既定は軽量検査。重なるブラウザ検査を一度だけ実行する", () => {
    expect(plan([])).toEqual([["npm", "test"], ["npm", "run", "build"]]);
    expect(plan(["answers"])[0]).toContain("e2e/answers.spec.js");
    expect(plan(["browser", "answers", "browser"])).toEqual(plan(["browser"]));
    expect(plan(["browser"]).flat()).toContain("test:p2-ui");
  });

  it("public は本編の検査をまとめ、研究用APIや公開処理を呼ばない", () => {
    const commands = plan(["public"], { isolated: true }).map((step) => step.join(" "));
    const workflow = readFileSync(".github/workflows/deploy.yml", "utf8");
    const workflowChecks = workflow.split("\n")
      .map((line) => line.trim().replace(/^-? ?run: /, ""))
      .filter((line) => /^(npm (ci|test|run )|julia .*scripts\/)/.test(line));
    const normalized = (lines) => lines
      .map((line) => line.replace(" --startup-file=no", "").replace(/^npm ci .+$/, "npm ci"))
      .sort();
    // GitHubではビルドとブラウザが別のマシンで各自 npm ci を行う。
    expect(normalized(commands)).toEqual([...new Set(normalized(workflowChecks))]);
    expect(commands.join("\n")).not.toMatch(/deploy|--p2|test:p2-api|git push/);
  });

  it("一時環境は選択した検査に必要な依存だけを先に用意する", () => {
    const isolated = (names) => plan(names, { isolated: true });
    const juliaSetup = "scripts/setup-validation-env.jl";
    const categoricalSetup = "scripts/setup-categorical-validation-env.jl";
    expect(isolated(["quick"]).flat()).not.toContain("julia");
    expect(isolated(["r-bridge"])).toEqual([["python3", "scripts/build-r-to-julia.py"]]);
    expect(isolated(["report"])).toEqual([["python3", "scripts/build-rt-report.py", "--render"]]);
    expect(isolated(["examples", "notebooks"]).flat()).not.toContain("npm");
    expect(isolated(["examples", "notebooks"]).flat()).not.toContain(categoricalSetup);
    expect(isolated(["numeric", "examples"]).slice(0, 2).map((cmd) => cmd.at(-1)))
      .toEqual([juliaSetup, categoricalSetup]);
    expect(plan(["numeric"]).flat()).not.toContain(juliaSetup);
  });

  it("不明な指定や計画表示では、先行する検査もインストールも実行しない", () => {
    const cli = (...args) => spawnSync(process.execPath, ["scripts/check.mjs", ...args], { encoding: "utf8" });
    const dry = cli("quick", "--isolated", "--plan");
    expect(dry.status).toBe(0);
    expect(dry.stdout).toContain("npm ci");
    expect(dry.stdout).not.toContain("▶");
    const bad = cli("quick", "--isolated", "typo");
    expect(bad.status).not.toBe(0);
    expect(bad.stderr).toContain("typo");
    expect(bad.stdout).not.toContain("▶");
  });

  it("先行する検査が失敗したら終了コードを保ち、次のビルドを実行しない", () => {
    const dir = mkdtempSync(join(tmpdir(), "julia-test-cli-"));
    try {
      const stub = join(dir, "npm.cjs");
      writeFileSync(stub, 'console.log("called", ...process.argv.slice(2)); process.exitCode = 19;');
      const result = spawnSync(process.execPath, ["scripts/check.mjs", "quick"], {
        encoding: "utf8", env: { ...process.env, npm_execpath: stub },
      });
      expect(result.status).toBe(19);
      expect(result.stdout).toContain("called test");
      expect(result.stdout).not.toContain("called run build");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("未コミットの変更と新規教材を検査し、削除済みファイル、私的データと以前の出力は除く", () => {
    const root = mkdtempSync(join(tmpdir(), "julia test "));
    const git = (...args) => execFileSync("git", ["-C", root, ...args]);
    const write = (name, text) => {
      const path = join(root, name);
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, text);
    };
    try {
      git("init", "--quiet");
      write("src/a.js", "staged");
      write("src/deleted.js", "delete");
      git("add", "src");
      write("src/a.js", "worktree");
      rmSync(join(root, "src/deleted.js"));
      write("src/日本語 の例.js", "new");
      write(".gitignore", "src/private.txt\n");
      const excluded = [
        "src/private.txt", "examples/reproducible-study/data/raw/private.csv", "examples/rt-report/private.csv",
        "examples/r-to-julia/private.csv",
        "dist/index.html", ".env", "src/.env.local", "docs/answers.jl",
      ];
      for (const path of excluded) write(path, "local");

      let temporary;
      expect(() => withSnapshot(root, (copy) => {
        temporary = copy;
        expect(readFileSync(join(copy, "src/a.js"), "utf8")).toBe("worktree");
        expect(readFileSync(join(copy, "src/日本語 の例.js"), "utf8")).toBe("new");
        for (const path of [...excluded, "src/deleted.js", ".git"]) {
          expect(existsSync(join(copy, path)), path).toBe(false);
        }
        writeFileSync(join(copy, "src/a.js"), "test output");
        throw new Error("stop");
      })).toThrow("stop");
      expect(existsSync(temporary)).toBe(false);
      expect(readFileSync(join(root, "src/a.js"), "utf8")).toBe("worktree");
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

describe("執筆時の検査", () => {
  const selected = (...files) => plan(selectChanges(files).names);

  it("説明の順番と途中問題を含む直リンクを区別し、配布物と実行画面も探せる", () => {
    const lesson = (id) => spawnSync(process.execPath, ["scripts/lesson.mjs", id], { encoding: "utf8" });
    const result = lesson("r-to-julia");
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("#lesson/r-to-julia/2　練習問題 1");
    expect(result.stdout).toContain("#lesson/r-to-julia/3　説明 2");
    expect(result.stdout).toContain("public/templates/r-to-julia.zip");
    expect(result.stdout).toContain("public/screens/r-connect.png");
    expect(lesson("src/data/lessons/2-data/l14-dataframes.js").stdout).toContain("#course/r-first");
    expect(lesson("unknown-lesson-id").status).not.toBe(0);
  });

  it("実習の画面だけならJuliaを準備せず、対象の操作を一度に確認する", () => {
    expect(selected("src/study/ReportGuide.jsx")).toEqual(plan(["quick", "study"]));
    expect(selected("public/screens/r-connect.png").at(-1)).toEqual([
      "npm", "run", "test:e2e", "--", "e2e/learning-flow.spec.js", "e2e/study.spec.js",
    ]);
    expect(plan(["flow", "study", "browser"])).toEqual(plan(["browser"]));
    expect(selected("src/route.js", "src/study/ReportGuide.jsx")).toEqual(plan(["quick", "browser"]));
    expect(selected("public/notebooks/nb1.jl")).toEqual(plan(["quick", "flow", "notebooks"]));
  });

  it("抽出対象の全章を検査し、レシピを含む場合にもJuliaの二重実行を避ける", () => {
    for (const [, id] of chapters) {
      const meta = LESSON_CATALOG.find((lesson) => lesson.id === id);
      expect(selected("src/data/lessons/" + meta.path).at(-1), id).toContain("--chapters");
    }
    expect(selected("src/data/lessons/0-basics/l01-intro.js")).toEqual(plan(["quick", "flow", "answers"]));
    expect(selected("src/study/rt-study.R")).toEqual(plan(["quick", "study", "chapters"]));
    for (const input of ["public/data/glmm-probabilities.jl", "scripts/build-glmm-figure.jl",
                         "src/data/glmmPredictions.json", "src/data/glmmPredictions.js", "src/data/gamm.js", "src/data/eyePractice.js"]) {
      expect(selected(input)).toEqual(plan(["quick", "flow", "chapters"]));
    }
    expect(selected("src/data/researchPackages.js")).toEqual(plan(["quick", "flow", "chapters"]));
    expect(selected("src/data/interaction.js")).toEqual(plan(["quick", "flow"]));
    expect(selected("src/data/plotRecipes.js")).toEqual(plan(["quick", "flow", "examples"]));
    expect(selected("src/data/rPackages.js")).toEqual(plan(["quick", "flow", "chapters"]));
    expect(selected("src/repairs.js")).toEqual(plan(["quick", "flow", "chapters"]));
    for (const lesson of LESSON_CATALOG.filter((l) => l.repairSteps)) {
      expect(selected("src/data/lessons/" + lesson.path).at(-1), lesson.id).toContain("--chapters");
    }
    expect(plan(["examples", "chapters"])).toEqual(plan(["examples"]));
    expect(selected("src/data/toolkit.js").at(-1)).toEqual(plan(["examples"])[0]);
  });

  it("共通CSVだけを変更しても、両方の実習とノートを検査する", () => {
    const both = ["quick", "bundles", "flow", "study", "r-bridge", "report", "chapters", "notebooks"];
    expect(selected("public/data/rt_data.csv")).toEqual(plan(both));
    for (const file of ["examples/rt-report/report.qmd", "public/templates/rt-report.zip", "public/templates/rt-report.html"]) {
      expect(selected(file)).toEqual(plan(["quick", "study", "bundles", "report"]));
    }
    expect(selected("examples/r-to-julia/rt.jl")).toEqual(plan(["quick", "study", "bundles", "r-bridge"]));
    expect(selected("src/data/lessons/bridge/b03-juliacall.js").flat()).toContain("scripts/build-r-to-julia.py");
    expect(selected("public/templates/reproducible-study-template.tar")).toEqual(plan(["quick", "flow", "numeric"]));
  });

  it("release はZIPの照合を先に行い、公開条件と両実習を含め、書き出し・公開・研究APIを実行しない", () => {
    const options = { isolated: true };
    const full = plan(["release"], options);
    expect(full).toEqual(plan(["public", "report", "r-bridge", "bundles"], options));
    expect(full.slice(0, 2)).toEqual([
      ["python3", "scripts/build-rt-report.py"],
      ["python3", "scripts/build-r-to-julia.py", "--check-only"],
    ]);
    expect(full.flat().filter((arg) => arg === "ci")).toHaveLength(1);
    expect(full.flat().join(" ")).not.toMatch(/--build|deploy|git push|--p2|test:p2-api/);
    expect(full.findIndex((cmd) => cmd.includes("test:e2e"))).toBeLessThan(full.findIndex(([cmd]) => cmd === "julia"));
  });

  it("Gitの比較元、ステージ、未ステージ、移動前後、未追跡を区別し、無視ファイルは除く", () => {
    const root = mkdtempSync(join(tmpdir(), "lesson changes "));
    const git = (...args) => execFileSync("git", ["-C", root, ...args]);
    const write = (file, value) => writeFileSync(join(root, file), value);
    const commit = () => git("-c", "user.email=test@example.org", "-c", "user.name=Test",
      "-c", "commit.gpgsign=false", "commit", "--quiet", "-m", "fixture");
    const cli = (...args) => spawnSync(process.execPath, ["scripts/check.mjs", "changed", ...args], {
      encoding: "utf8", env: { ...process.env, GIT_DIR: join(root, ".git"), GIT_WORK_TREE: root },
    });
    try {
      git("init", "--quiet");
      write(".gitignore", "private.csv\n");
      write("old", "moving");
      write("staged", "before");
      write("unstaged", "before");
      git("add", ".");
      commit();
      mkdirSync(join(root, "public", "data"), { recursive: true });
      write("public/data/rt_data.csv", "example");
      git("add", "public");
      commit();
      expect(changedFiles(root)).toEqual([]);
      expect(cli("--isolated").stdout).toContain("未実行");
      git("mv", "old", "new");
      write("staged", "after");
      git("add", "staged");
      write("unstaged", "after");
      write("日本語 の例", "added");
      write("private.csv", "ignored");
      const working = ["old", "new", "staged", "unstaged", "日本語 の例"];
      expect(changedFiles(root).sort()).toEqual(working.sort());
      expect(changedFiles(root, "HEAD~1").sort()).toEqual([...working, "public/data/rt_data.csv"].sort());
      const dry = cli("--since", "HEAD~1", "--plan", "--isolated");
      expect(dry.status).toBe(0);
      expect(dry.stdout).toContain("--render");
      expect(dry.stdout).not.toMatch(/▶|private\.csv/);
      for (const ref of ["--help-me", "missing-reference"]) {
        const fail = cli("--since", ref, "--isolated");
        expect(fail.status).not.toBe(0);
        expect(fail.stdout).not.toContain("▶");
      }
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
