// 画面と同じデータ・コピー処理から Julia 実行用のファイルを切り出す。
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { extractCopyableCode } from "../src/clipboard.js";
import { LESSON_CATALOG } from "../src/data/lessons/catalog.js";
import { STARTER_RECIPES } from "../src/data/toolkit.js";

const dir = process.argv[2];
for (const { filename, code } of STARTER_RECIPES) {
  writeFileSync(join(dir, filename), code);
}

// 同じ章の先行ページで定義した変数・関数も含めて実行する。
const chapters = [
  ["l14", "dataframes-introduction", [2, 3, 4]],
  ["l15", "groupby-join", [2, 3, 5]],
  ["m03", "custom-likelihood-optimization", [2, 3, 4, 5]],
  ["m05", "ordinal-multinomial-mle", [1, 2, 3, 4, 5]],
  ["a05", "hierarchical-ordinal-choice", [1, 2, 3, 4]],
  ["a06", "correspondence-analysis-mca", [1]],
];
for (const [key, id, pages] of chapters) {
  const { path } = LESSON_CATALOG.find((lesson) => lesson.id === id);
  const { default: lesson } = await import(`../src/data/lessons/${path}`);
  for (const number of pages) {
    const { code, out } = lesson.pages[number - 1];
    if (!code) throw new Error(`Missing example: ${id} page ${number}`);
    const file = join(dir, `${key}-${number}`);
    writeFileSync(file + ".jl", extractCopyableCode(code));
    writeFileSync(file + ".expected", out ?? "");
  }
}
