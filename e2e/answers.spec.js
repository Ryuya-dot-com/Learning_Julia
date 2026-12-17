import { expect, test } from "@playwright/test";
import { LESSON_CATALOG } from "../src/data/lessons/catalog.js";
import { buildLessonItems } from "../src/data/lessons/registry.js";
import { LEARNING_PATHS } from "../src/data/toolkit.js";

// 正解の妥当性は別途検討する。ここでは画面が登録解を受け付けることを調べる。
async function answer(main, { e, i }, count) {
  await expect(main.getByRole("heading", { level: 2 })).toHaveText(`練習問題 ${i + 1} / ${count}`);
  if (e.k === "fill") {
    const input = main.getByRole("textbox");
    await input.fill(e.show);
    await input.press("Enter");
  } else if (e.k === "tf") {
    for (const [index, item] of e.items.entries()) {
      const label = item.a ? "正しい" : "まちがい";
      await main.getByRole("button", { name: `記述${index + 1}を「${label}」にする` }).click();
    }
    await main.getByRole("button", { name: "答え合わせ" }).click();
  } else {
    // 選択肢の表示順を採点側のシャッフル実装から独立させる。
    const label = RegExp.escape(e.opts[e.ans].trim().replace(/\s+/g, " "));
    await main.getByRole("button", { name: new RegExp("^[A-Z] " + label + "$") }).click();
  }
  await expect(main.getByText("クリア済み ✓", { exact: true })).toBeVisible();
}

for (const courseId of ["r-first", "r-stats", "all"]) {
  const course = LEARNING_PATHS.find((path) => path.id === courseId);
  const walk = course.compareR === true;
  const name = courseId === "r-first" ? "R入門" : "R統計";
  const lessons = walk
    ? course.lessonIds.map((id) => LESSON_CATALOG.find((lesson) => lesson.id === id))
    : LESSON_CATALOG;
  const total = lessons.reduce((sum, lesson) => sum + lesson.exCount, 0);

  test(walk ? name + "をスマホ幅で最初から修了まで進める" : "全レッスンの登録解と合計の進捗を確認する", async ({ page }) => {
    test.setTimeout(480_000);
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    if (walk) await page.setViewportSize({ width: 320, height: 720 });
    await page.goto(walk ? "./#course/" + courseId : "./");
    await page.addStyleTag({ content: "* { animation: none !important; transition: none !important; }" });
    const main = page.getByRole("main");
    const button = (name) => main.getByRole("button", { name });
    await expect(main.getByText(`0 / ${total} 問`, { exact: true })).toBeVisible();
    if (walk) await button("コースをはじめる").click();

    for (const [index, meta] of lessons.entries()) {
      await test.step(meta.title, async () => {
        const { default: lesson } = await import(`../src/data/lessons/${meta.path}`);
        if (walk && index > 0) await button("次のレッスンへすすむ").click();
        for (const [step, item] of buildLessonItems(lesson).entries()) {
          if (!walk) {
            if (item.kind === "page") continue;
            await page.goto(`./#lesson/${meta.id}/${step + 1}`);
          }
          await expect(main.getByRole("heading", { level: 1 })).toHaveText(lesson.title);
          if (item.kind === "done") {
            await expect(main.getByText(`うち ${lesson.ex.length} 問は一発クリア`)).toBeVisible();
            const reflection = main.getByRole("heading", { name: "自分の言葉で振り返る（任意）" });
            await expect(reflection).toBeVisible();
            if (walk) {
              const answer = main.locator("details").filter({ hasText: "考え方を見る" });
              await expect(answer.locator("p")).toBeHidden();
              await answer.locator("summary").press("Enter");
              await expect(answer.locator("p")).toHaveText(lesson.reflection.answer.replaceAll("`", ""));
              expect(await page.evaluate(() => document.documentElement.scrollWidth), meta.title).toBe(320);
            }
            break;
          }
          if (item.kind === "ex") {
            await test.step(`練習問題 ${item.i + 1}`, () => answer(main, item, lesson.ex.length));
          } else {
            await expect(main.getByRole("heading", { level: 2 })).toHaveText(item.p.t);
            if (item.p.rNote) await expect(main.locator("details[open]")).toBeVisible();
            expect(await page.evaluate(() => document.documentElement.scrollWidth), item.p.t).toBe(320);
          }
          if (walk) await button(/^(次へ →|まとめへ)$/).click();
        }
      });
    }
    await button("レッスン一覧にもどる").click();
    await expect(main.getByText(`${total} / ${total} 問`, { exact: true })).toBeVisible();
    if (walk) {
      await expect(main.getByText(`「${course.label}」を修了しました！`)).toBeVisible();
      await button(/^次のコースへ/).click();
      await expect(page).toHaveURL(new RegExp("#course/" + course.nextPath + "$"));
      const next = LEARNING_PATHS.find((path) => path.id === course.nextPath);
      const heading = main.getByRole("heading", { level: 2, name: next.label, exact: true });
      await expect(heading).toBeFocused();
      await expect(heading).toBeInViewport();
    }
    expect(errors).toEqual([]);
  });
}
