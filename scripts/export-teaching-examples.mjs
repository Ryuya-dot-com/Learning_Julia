// 画面と同じデータ・コピー処理から Julia 実行用のファイルを切り出す。
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { predictions, people, items, codes } from "../src/data/glmmPredictions.js";
import { chapters } from "./teaching-chapters.mjs";
import { extractCopyableCode } from "../src/clipboard.js";
import { repairScript } from "../src/repairs.js";
import { LESSON_CATALOG } from "../src/data/lessons/catalog.js";
import { ROSETTA_ITEMS, STARTER_RECIPES } from "../src/data/toolkit.js";
import { pairedExample } from "../src/study/paired.js";
import { analysisOutput, readTrials, summarize } from "../src/study/rt.js";

const dir = process.argv[2];
for (const { filename, code } of STARTER_RECIPES) {
  writeFileSync(join(dir, filename), code);
}

for (const { id, juliaCode } of ROSETTA_ITEMS) {
  writeFileSync(join(dir, `lookup-${id}.jl`), extractCopyableCode(juliaCode));
}

// 修正前の配布ファイルと、別解を含む登録解を実行して出力を照合する。
for (const { path, id, repairSteps } of LESSON_CATALOG) {
  if (!repairSteps) continue;
  const { default: lesson } = await import(`../src/data/lessons/${path}`);
  for (const [index, ex] of lesson.ex.entries()) {
    if (ex.initial === undefined) continue;
    for (const [variant, value] of [ex.initial, ...ex.accept].entries()) {
      const stem = join(dir, `repair-${id}-${index + 1}-${variant}`);
      writeFileSync(stem + ".jl", repairScript(ex, value));
      writeFileSync(stem + ".expected", variant === 0 ? ex.before : ex.after);
    }
  }
}

// 研究実習で表示する結果と、配布する2本のスクリプトの出力を照合する。
const trials = readTrials(readFileSync(new URL("../public/data/rt_data.csv", import.meta.url), "utf8"));
const output = analysisOutput({ correct: summarize(trials, "correct"), all: summarize(trials, "all") });
writeFileSync(join(dir, "study-001.expected"), output);
for (const ext of ["jl", "R"]) {
  const source = readFileSync(new URL(`../src/study/rt-study.${ext}`, import.meta.url), "utf8");
  writeFileSync(join(dir, `study-001.${ext}`), extractCopyableCode(source));
}

for (const rule of ["correct", "all"]) {
  const example = pairedExample(summarize(trials, rule), rule);
  const stem = join(dir, "paired-" + rule);
  writeFileSync(stem + ".jl", extractCopyableCode(example.julia));
  writeFileSync(stem + ".expected", example.juliaOutput);
  writeFileSync(stem + ".R", extractCopyableCode(example.r));
  writeFileSync(stem + ".R.expected", example.rOutput);
}

// 対話図の全組を配布するJuliaファイルと同じ順で並べる。
const probabilities = [];
for (let s = 1; s <= people; s++) {
  for (let i = 1; i <= items; i++) {
    for (const coding of codes.keys()) {
      const { known, zero, marginal, observed, slope, intercept } = predictions(s, i, coding);
      probabilities.push([...known, ...zero, ...marginal, observed === "B" ? 1 : 0, slope, intercept].join(" "));
    }
  }
}
writeFileSync(join(dir, "glmm-figure.txt"), probabilities.join("\n"));

for (const [key, id, pages] of chapters) {
  const { path } = LESSON_CATALOG.find((lesson) => lesson.id === id);
  const { default: lesson } = await import(`../src/data/lessons/${path}`);
  if (lesson.pages[0].scripts) {
    // 章別の抽出コードと、同じ章を一括実行する配布ファイルを分ける。
    for (const script of lesson.pages[0].scripts) writeFileSync(join(dir, "download-" + script.filename), script.code);
  }
  for (const number of pages) {
    const { code, out, rCode } = lesson.pages[number - 1];
    if (!code) throw new Error(`Missing example: ${id} page ${number}`);
    // Julia側はファイル名順で実行する。4ページ目の変数を17ページ目でも使う。
    const file = join(dir, `${key}-${String(number).padStart(3, "0")}`);
    writeFileSync(file + ".jl", extractCopyableCode(code));
    if (rCode) writeFileSync(file + ".R", rCode);
    writeFileSync(file + ".expected", out ?? "");
  }
}
