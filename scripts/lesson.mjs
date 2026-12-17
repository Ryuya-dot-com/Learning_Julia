// 教材と同じ組み立て方で、途中問題を含む表示順と編集対象を確認する。
import { LESSON_CATALOG } from "../src/data/lessons/catalog.js";
import { buildLessonItems } from "../src/data/lessons/registry.js";
import { LEARNING_PATHS } from "../src/data/toolkit.js";
import { formatHashRoute } from "../src/route.js";
import { selectChanges } from "./check-changes.mjs";
import { chapters } from "./teaching-chapters.mjs";

const query = process.argv.slice(2).join(" ").replace(/^src\/data\/lessons\//, "");
const exact = LESSON_CATALOG.find(({ id, path }) => id === query || path === query);
const matches = exact ? [exact] : LESSON_CATALOG.filter(({ id, title, path }) =>
  [id, title, path].some((s) => s.toLowerCase().includes(query.toLowerCase()))
);

if (!matches.length) {
  console.error("該当する章がありません。npm run lesson で章IDを確認できます。");
  process.exitCode = 1;
} else if (matches.length > 1) {
  for (const { id, title } of matches) console.log(id, "　", title);
} else {
  const [meta] = matches;
  const { id, path } = meta;
  console.log(`${id}　${meta.title}\nsrc/data/lessons/${path}`);
  const { default: lesson } = await import(`../src/data/lessons/${path}`);
  const stale = ["id", "title", "tag"].filter((key) => lesson[key] !== meta[key]);
  if (lesson.ex.length !== meta.exCount) stale.push("exCount");
  if (stale.length) {
    console.error("catalog.js と本文が一致しません。", stale.join(", "));
    process.exitCode = 1;
  }
  for (const course of LEARNING_PATHS) {
    if (!Array.isArray(course.lessonIds)) continue;
    const index = course.lessonIds.indexOf(id);
    if (index >= 0) console.log(`#course/${course.id}　${index + 1} / ${course.lessonIds.length}　${course.label}`);
  }
  const { names } = selectChanges(["src/data/lessons/" + path]);
  console.log("検索語　" + meta.kw);
  console.log("この章を変更したときの検査　" + names.join(" "));
  const tested = chapters.find(([, chapter]) => chapter === id)?.[2] ?? [];
  console.log("chapters で実行する説明ページ番号　" + (tested.join(", ") || "なし"));
  let number = 0;
  for (const [i, item] of buildLessonItems(lesson).entries()) {
    const route = formatHashRoute({ name: "lesson", id, step: i + 1 });
    if (item.kind === "page") {
      const { t, screen, lang, rCode, download } = item.p;
      console.log(`${route}　説明 ${++number}　${t}`);
      if (download) console.log("  public/" + download.path);
      if (screen) {
        console.log(`  public/screens/${lang === "R" ? "r" : "julia"}-${screen}.png`);
        if (rCode) console.log(`  public/screens/r-${screen}.png`);
      }
    } else if (item.kind === "ex") {
      console.log(`${route}　練習問題 ${item.i + 1}（${item.e.initial !== undefined ? "コード修正" : item.e.k}）`);
    } else {
      console.log(route, "　まとめ");
    }
  }
}
