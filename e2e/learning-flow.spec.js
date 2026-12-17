import { expect, test } from "@playwright/test";

const APP_ORIGIN = "http://127.0.0.1:43921";
const failuresByPage = new WeakMap();

test.beforeEach(async ({ page }) => {
  const failures = [];
  failuresByPage.set(page, failures);

  page.on("pageerror", (error) => failures.push(`pageerror: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() === "error") failures.push(`console: ${message.text()}`);
  });
  page.on("requestfailed", (request) => {
    failures.push(`requestfailed: ${request.url()} (${request.failure()?.errorText || "unknown"})`);
  });
  page.on("response", (response) => {
    const url = new URL(response.url());
    if (url.origin === APP_ORIGIN && response.status() >= 400) {
      failures.push(`http ${response.status()}: ${response.url()}`);
    }
  });
});

test.afterEach(async ({ page }) => {
  expect(failuresByPage.get(page), "ブラウザ実行時エラーや失敗した通信がない").toEqual([]);
});

// focus()で飛ばさず、実際のTab順から操作できることを確認する。
async function expectImageLoaded(image) {
  // src が確定した後も読み込みは続く。壊れた画像も complete になるため幅も確認する。
  await expect(image).toHaveJSProperty("complete", true);
  expect(await image.evaluate((img) => img.naturalWidth)).toBeGreaterThan(0);
}

async function tabTo(page, target, backwards = false) {
  for (let i = 0; i < 80; i += 1) {
    if (await target.evaluate((element) => element === document.activeElement)) return;
    await page.keyboard.press(backwards ? "Shift+Tab" : "Tab");
  }
  await expect(target).toBeFocused();
}

test("キーボードで目次を飛ばし、教材・まとめ・ホームを移動できる", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("./");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "本文へ移動" });
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
  await page.keyboard.press("Enter");
  const main = page.getByRole("main", { name: "本文" });
  await expect(main).toBeFocused();
  const notebookNames = await main.getByRole("link", { name: /演習ノート/ })
    .evaluateAll((links) => links.map((link) => link.getAttribute("aria-label")));
  expect(notebookNames).toHaveLength(8);
  expect(new Set(notebookNames).size).toBe(8);
  await tabTo(page, main.getByRole("button", { name: "レッスン1をはじめる" }));
  await page.keyboard.press("Enter");
  await expect(main.getByRole("heading", { name: "Juliaへようこそ" })).toBeFocused();
  await expect(main.getByRole("heading", { level: 1 })).toHaveText("Juliaってなに?");
  await expect(page).toHaveTitle("Juliaってなに? — はじめてのJulia");
  for (let i = 0; i < 6; i += 1) {
    await tabTo(page, main.getByRole("button", { name: /^(次へ →|まとめへ)$/ }));
    await page.keyboard.press("Enter");
    await expect(main.getByRole("heading", { level: 2 })).toBeFocused();
  }
  await expect(main.getByRole("heading", { name: "おつかれさまでした" })).toBeFocused();
  await tabTo(page, main.getByRole("button", { name: "練習問題 1 にもどる" }));
  await page.keyboard.press("Enter");
  await expect(main.getByRole("heading", { name: "練習問題 1 / 3" })).toBeFocused();
  await tabTo(page, main.getByRole("button", { name: "← レッスン一覧" }), true);
  await page.keyboard.press("Enter");
  await expect(main.getByRole("heading", { name: "はじめてのJulia", exact: true })).toBeFocused();
  await tabTo(page, main.getByRole("button", { name: "チートシート", exact: true }), true);
  await page.keyboard.press("Enter");
  await expect(main.getByRole("heading", { name: "Julia チートシート" })).toBeFocused();
  await expect(page).toHaveTitle("Julia チートシート — はじめてのJulia");
  await tabTo(page, main.getByRole("button", { name: "← もどる" }), true);
  await page.keyboard.press("Enter");
  await expect(main.getByRole("heading", { name: "はじめてのJulia", exact: true })).toBeFocused();
});

test("3形式の問題をキーボードで解き、ヒント・正解後にも操作位置を保つ", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("button", { name: /探索の可視化/ }).click();
  for (let i = 0; i < 4; i += 1) await page.getByRole("button", { name: "次へ →" }).click();
  const status = page.getByRole("status");
  await tabTo(page, page.getByRole("button", { name: /折れ線グラフ/ }));
  await page.keyboard.press("Enter");
  await expect(status).toContainText("もう一度");
  await tabTo(page, page.getByRole("button", { name: "ヒントを見る" }));
  await page.keyboard.press("Enter");
  await expect(status).toBeFocused();
  await expect(status).toContainText("ヒント:");
  await tabTo(page, page.getByRole("button", { name: /ヒストグラム/ }), true);
  await page.keyboard.press("Enter");
  await expect(status).toBeFocused();
  await expect(page.getByText("クリア済み ✓")).toBeVisible();

  await tabTo(page, page.getByRole("button", { name: "次へ →" }));
  await page.keyboard.press("Enter");
  const answer = page.getByRole("textbox", { name: "関数名" });
  await expect(answer).toHaveAccessibleDescription(/条件ごとに反応時間/);
  await tabTo(page, answer);
  await page.keyboard.type("wrong");
  await page.keyboard.press("Enter");
  await expect(answer).toHaveAttribute("aria-invalid", "true");
  await expect(answer).toBeFocused();
  await page.keyboard.press("ControlOrMeta+A");
  await page.keyboard.type("boxplot");
  await page.keyboard.press("Enter");
  await expect(answer).toBeDisabled();
  await expect(status).toBeFocused();
  await tabTo(page, page.getByRole("button", { name: "次へ →" }));
  await page.keyboard.press("Enter");

  for (let i = 1; i <= 3; i += 1) {
    const mark = page.getByRole("button", { name: `記述${i}を「${i === 3 ? "まちがい" : "正しい"}」にする` });
    await expect(mark).toHaveAccessibleDescription(/箱ひげ図|列名|軸ラベル/);
    await tabTo(page, mark);
    await page.keyboard.press("Space");
    await expect(mark).toHaveAttribute("aria-pressed", "true");
  }
  await tabTo(page, page.getByRole("button", { name: "答え合わせ" }));
  await page.keyboard.press("Enter");
  await expect(status).toContainText("初見でパーフェクト");
  await expect(status).toBeFocused();
  // クリア済み問題への再訪時は、通知ではなく見出しから読める。
  await tabTo(page, page.getByRole("button", { name: "← 前へ" }));
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "練習問題 2 / 3" })).toBeFocused();
});

test("穴埋めでは配列の演算と識別子の大文字・小文字を区別する", async ({ page }) => {
  for (const [route, invalid, valid] of [
    ["classical-test-theory/8", ["1.-x", "1-x", "1 - x"], "1 .- x"],
    ["data-types/9", ["bool"], "Bool"],
  ]) {
    await page.goto("./#lesson/" + route);
    const input = page.getByRole("main").getByRole("textbox");
    for (const answer of invalid) {
      await input.fill(answer);
      await input.press("Enter");
      await expect(input).toHaveAttribute("aria-invalid", "true");
    }
    await input.fill(valid);
    await input.press("Enter");
    await expect(input).toBeDisabled();
  }
});

test("正誤問題で誤答後に移動しても、訂正と再訪を初見正解にしない", async ({ page }) => {
  await page.goto("./#lesson/broadcasting/7");
  const button = (name) => page.getByRole("button", { name, exact: true });
  for (const first of ["正しい", "まちがい"]) {
    await button(`記述1を「${first}」にする`).click();
    await button("記述2を「正しい」にする").click();
    await button("記述3を「正しい」にする").click();
    await button("答え合わせ").click();
    if (first === "正しい") {
      await expect(page.getByRole("status")).toContainText("2 / 3");
      await button("← 前へ").click();
      await button("次へ →").click();
    }
  }
  await expect(page.getByRole("status")).toContainText("全問正解");
  await expect(page.getByRole("status")).not.toContainText("初見");
  await button("次へ →").click();
  await expect(page.getByRole("textbox")).toHaveValue("avg_ms .- rt");
  await button("← 前へ").click();
  await expect(page.getByRole("status")).toContainText("全問正解");
  await expect(page.getByRole("status")).not.toContainText("初見");
});

test("最短コースで変数と計算の次は配列へ進み、一覧に戻ってもコースを保持する", async ({ page }) => {
  await page.goto("./");
  const main = page.getByRole("main");
  const button = (name) => main.getByRole("button", { name });
  const course = button("最短・実データ入門 (14)");
  await course.click();
  await button(/変数と計算/).click();
  for (let i = 0; i < 4; i += 1) await button("次へ →").click();
  const input = main.getByRole("textbox");
  await input.fill("＝");
  await input.press("Enter");
  await expect(input).toBeDisabled();
  await button("次へ →").click();
  await button(/16$/).click();
  await button("次へ →").click();
  await button(/3\.5$/).click();
  await button("まとめへ").click();
  await expect(main.getByText(/3 問は一発クリア/)).toBeVisible();
  await button("次のレッスンへすすむ").click();
  await expect(page).toHaveURL(/#lesson\/arrays$/);
  await button("← レッスン一覧").click();
  await expect(course).toHaveAttribute("aria-pressed", "true");
  await expect(main.getByText(/（1 \/ 14 修了）/)).toBeVisible();
});

for (const [width, fontPercent] of [[320, 100], [640, 200], [320, 200]]) {
  test(`本文・解答欄・早見表が収まり、コードをキーで横スクロールできる (${width}px・文字${fontPercent}%)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("./");
    await page.evaluate((percent) => { document.documentElement.style.fontSize = `${percent}%`; }, fontPercent);
    const fits = async () => expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await fits();
    await page.getByRole("button", { name: /探索の可視化/ }).click();
    await page.getByRole("button", { name: "次へ →" }).click();
    await fits();
    const code = page.getByRole("region", { name: "Juliaコード" });
    await tabTo(page, code);
    await expect(code).toBeFocused();
    await expect(code).toHaveCSS("outline-color", "rgb(255, 255, 255)");
    await expect(code).toHaveCSS("outline-style", "solid");
    await expect(code).toHaveCSS("outline-offset", "-3px");
    expect(await code.evaluate((element) => element.scrollWidth > element.clientWidth)).toBe(true);
    await page.keyboard.press("ArrowRight");
    await expect.poll(() => code.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0);
    for (let i = 0; i < 4; i += 1) await page.getByRole("button", { name: "次へ →" }).click();
    await fits();
    const answer = page.getByRole("textbox", { name: "関数名" });
    const bounds = await answer.boundingBox();
    expect(bounds.width).toBeGreaterThan(60);
    await answer.fill("boxplot");
    await page.getByRole("button", { name: "答え合わせ" }).click();
    await expect(page.getByText("クリア済み ✓")).toBeVisible();
    await page.getByRole("button", { name: "次へ →" }).click();
    await fits();
    await page.getByRole("button", { name: "← レッスン一覧" }).click();
    await page.getByRole("button", { name: "チートシート", exact: true }).click();
    await fits();
  });
}

test("ホームから教材を遅延読込し、解答と進捗反映まで操作できる", async ({ page }) => {
  const lessonChunks = [];
  page.on("response", (response) => {
    if (/\/assets\/l01-intro-[^/]+\.js$/.test(new URL(response.url()).pathname)) {
      lessonChunks.push(response.url());
    }
  });

  await page.goto("./");
  await expect(page).toHaveTitle(/はじめてのJulia/);
  await expect(page.getByRole("heading", { level: 1, name: "はじめてのJulia" })).toBeVisible();
  await expect(page.getByText(/番号付き全37レッスン＋補講29本/)).toBeVisible();
  await expect(page.getByText(/R・Stan・Python連携5本/)).toBeVisible();

  await page.getByRole("button", { name: "レッスン1をはじめる" }).click();
  await expect(page.getByRole("heading", { level: 2, name: "Juliaへようこそ" })).toBeVisible();
  expect(lessonChunks, "選択した教材だけのproduction chunkを取得する").toHaveLength(1);

  await page.getByRole("button", { name: "次へ →" }).click();
  await expect(page.getByRole("heading", { level: 2, name: "はじめてのコード" })).toBeVisible();
  await page.getByRole("button", { name: "次へ →" }).click();
  await expect(page.getByRole("heading", { level: 2, name: "対話しながら実行する" })).toBeVisible();
  await page.getByRole("button", { name: "次へ →" }).click();

  await expect(page.getByText("練習問題 1 / 3")).toBeVisible();
  await page.getByRole("button", { name: /println/ }).click();
  await expect(page.getByRole("status")).toContainText("println");

  await page.getByRole("button", { name: "← レッスン一覧" }).click();
  await expect(page.getByText(/1 \/ \d+ 問/)).toBeVisible();
});

test("意図的なMethodErrorは教材として表示し、実行時エラーにはしない", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("button", { name: /データの型/ }).click();
  await expect(page.getByRole("heading", { level: 2, name: "データには「種類」がある" })).toBeVisible();

  await page.getByRole("button", { name: "次へ →" }).click();
  await page.getByRole("button", { name: "次へ →" }).click();
  await expect(page.getByRole("heading", { level: 2, name: "型を知るとエラーに強くなる" })).toBeVisible();
  await expect(page.getByText(/ERROR: MethodError: no method matching/)).toBeVisible();
  await expect(page.getByText(/String型 と Int64型/)).toBeVisible();
  await expect(page.getByRole("alert")).toHaveCount(0);
});

for (const width of [900, 390]) {
  test(`回帰診断の途中問題・復習・未解答への復帰を操作できる (${width}px)`, async ({ page }) => {
    test.setTimeout(60_000);
    await page.setViewportSize({ width, height: 844 });
    await page.goto("./");
    await page.getByRole("button", { name: "回帰診断とVIF" }).click();
    for (let i = 0; i < 6; i += 1) await page.getByRole("button", { name: "次へ →" }).click();
    await expect(page.getByText("練習問題 1 / 6")).toBeVisible();

    const wrong = page.getByRole("button", { name: /VIFが高いと決めつけて説明変数を削除/ });
    await wrong.click();
    const review = page.locator("details");
    const summary = review.locator("summary");
    await expect(review).not.toHaveAttribute("open", "");
    await summary.focus();
    await page.keyboard.press("Enter");
    await expect(review).toHaveAttribute("open", "");
    await expect(review.locator("pre").filter({ hasText: "hc3_vcov" })).toBeVisible();
    await expect(review.locator("pre").filter({ hasText: "0.534" })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.keyboard.press("Enter");
    await expect(review).not.toHaveAttribute("open", "");
    await expect(wrong).toContainText("✕");
    await page.getByRole("button", { name: /分散モデルとHC3など分散不均一に頑健なSE/ }).click();
    await expect(page.getByText("クリア済み ✓")).toBeVisible();

    for (let i = 0; i < 3; i += 1) await page.getByRole("button", { name: "次へ →" }).click();
    await expect(page.getByText("練習問題 2 / 6")).toBeVisible();
    const answer = page.getByRole("textbox", { name: "R²を取り出す式" });
    await answer.fill("r2(a");
    await summary.click();
    await expect(review.locator("pre").filter({ hasText: "aux_x1" })).toBeVisible();
    await summary.click();
    await expect(answer).toHaveValue("r2(a");
    await answer.fill("r2(aux)");
    await answer.press("Enter");
    await expect(answer).toBeDisabled();

    for (let i = 0; i < 2; i += 1) await page.getByRole("button", { name: "次へ →" }).click();
    await expect(page.getByText("練習問題 3 / 6")).toBeVisible();
    const firstMark = page.getByRole("button", { name: "記述1を「まちがい」にする" });
    await firstMark.click();
    await page.getByRole("button", { name: "記述2を「正しい」にする" }).click();
    await summary.click();
    await summary.click();
    await expect(firstMark).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("button", { name: "記述2を「正しい」にする" })).toHaveAttribute("aria-pressed", "true");
    await page.getByRole("button", { name: "記述3を「まちがい」にする" }).click();
    await page.getByRole("button", { name: "答え合わせ" }).click();
    await expect(page.getByText("クリア済み ✓")).toBeVisible();

    async function goToSummary() {
      const next = page.getByRole("button", { name: /^(次へ →|まとめへ)$/ });
      for (let i = 0; i < 30 && await next.count(); i += 1) await next.click();
      await expect(next).toHaveCount(0);
    }
    await goToSummary();
    await expect(page.getByText("未クリアの練習問題が 3 問あります。", { exact: false })).toBeVisible();
    for (const [number, question, correct] of [
      [4, "リッジ回帰の係数が一意に求まりました", "罰則に応じた係数は得られたが"],
      [5, "最後に独立したテスト標本で予測誤差を報告します", "各foldの訓練部分で平均・SDを求めて"],
      [6, "その変数だけでOLSを当て直しました", "変数選択を含む探索結果とし"],
    ]) {
      await page.getByRole("button", { name: `練習問題 ${number} にもどる` }).click();
      await expect(page.getByText(`練習問題 ${number} / 6`)).toBeVisible();
      await expect(page.getByText(question, { exact: false })).toBeVisible();
      await page.getByRole("button", { name: new RegExp(correct) }).click();
      await goToSummary();
    }
    await expect(page.getByText("練習問題 6 問、すべてクリアしました。", { exact: false })).toContainText("うち 5 問は一発クリア");
    await page.getByRole("button", { name: "レッスン一覧にもどる" }).click();
    await expect(page.getByText(/6 \/ \d+ 問/)).toBeVisible();
    await page.getByRole("button", { name: "回帰診断とVIF" }).click();
    for (let i = 0; i < 6; i += 1) await page.getByRole("button", { name: "次へ →" }).click();
    await expect(page.getByText("クリア済み ✓")).toBeVisible();
    await expect(page.getByRole("button", { name: /分散モデルとHC3など分散不均一に頑健なSE/ })).toBeDisabled();
  });
}

test("ロードマップとNotebook配布リンクがPagesのbase pathで到達できる", async ({ page }) => {
  await page.goto("./");

  await page.getByRole("button", { name: /R・Stanへ渡すデータの契約/ }).click();
  await expect(page.getByRole("heading", { level: 2, name: "RとJuliaで同じ表を読むために" })).toBeVisible();
  for (let i = 0; i < 11; i += 1) {
    await page.getByRole("button", { name: "次へ →" }).click();
  }
  await expect(page.getByRole("link", { name: "R・Stan連携用の研究テンプレートを保存 (.tar)" })).toHaveAttribute(
    "href",
    "/Learning_Julia/templates/reproducible-study-template.tar"
  );
  await page.getByRole("button", { name: "← レッスン一覧" }).click();

  const notebook = page.getByRole("link", { name: "演習ノート ↓" }).first();
  await expect(notebook).toHaveAttribute("href", "/Learning_Julia/notebooks/nb1-data.jl");
  const notebookHref = await notebook.getAttribute("href");
  const notebookResponse = await page.request.get(new URL(notebookHref, page.url()).href);
  expect(notebookResponse.ok()).toBe(true);
  const notebookText = await notebookResponse.text();
  expect(notebookText).toContain("### A Pluto.jl notebook ###");
  expect(notebookText).toContain("保存前後の値の一致");

  for (const [index, file, expectedTexts] of [
    [1, "nb2-stats.jl", ["finite_number_nb2", "same_plot_nb2", "このデータでは棒は4本になります"]],
    [2, "nb3-sim.jl", ["確認した刺激リストとの一致", "不正な値を描いた図は合格にしません"]],
    [3, "nb4-model.jl", ["欠測を「全員陰性」として数えることはしません", "valid_histogram_nb4"]],
  ]) {
    const link = page.getByRole("link", { name: "演習ノート ↓" }).nth(index);
    await expect(link).toHaveAttribute("href", `/Learning_Julia/notebooks/${file}`);
    const response = await page.request.get(new URL(await link.getAttribute("href"), page.url()).href);
    expect(response.ok()).toBe(true);
    const source = await response.text();
    for (const expectedText of expectedTexts) expect(source).toContain(expectedText);
  }

  const graduationNotebook = page.getByRole("link", { name: "演習ノート ↓" }).nth(4);
  await expect(graduationNotebook).toHaveAttribute("href", "/Learning_Julia/notebooks/nb5-advanced.jl");
  const graduationHref = await graduationNotebook.getAttribute("href");
  const graduationResponse = await page.request.get(new URL(graduationHref, page.url()).href);
  expect(graduationResponse.ok()).toBe(true);
  const graduationText = await graduationResponse.text();
  expect(graduationText).toContain("## 卒業制作: 研究計画書の採点基準");
  expect(graduationText).toContain("解析失敗と特異適合を別々に記録します");
  expect(graduationText).toContain("detection_rate_all");
  expect(graduationText).toContain("scripts/nb5-design-comparison.jl nb5-run-01");
  expect(graduationText).toContain("Notebook単体のダウンロードには");
  expect(graduationText).toContain("全8項目の通過率・修正済み相関を確認しました");
  expect(graduationText).toContain("範囲外の値や欠測は丸めて採点しません");

  const intermediateNotebook = page.getByRole("link", { name: "演習ノート ↓" }).nth(5);
  await expect(intermediateNotebook).toHaveAttribute("href", "/Learning_Julia/notebooks/nb7-intermediate.jl");
  const nb7Response = await page.request.get(new URL(await intermediateNotebook.getAttribute("href"), page.url()).href);
  expect(nb7Response.ok()).toBe(true);
  expect(await nb7Response.text()).toContain("NB7: 中級編（高速化・並列化・独自推定）の演習ノート");

  const advancedNotebook = page.getByRole("link", { name: "演習ノート ↓" }).nth(6);
  await expect(advancedNotebook).toHaveAttribute("href", "/Learning_Julia/notebooks/nb8-advanced-comp.jl");
  const nb8Response = await page.request.get(new URL(await advancedNotebook.getAttribute("href"), page.url()).href);
  expect(nb8Response.ok()).toBe(true);
  expect(await nb8Response.text()).toContain("NB8: 上級編（動的モデル・MCMC・計算統計）の演習ノート");

  const bridgeNotebook = page.getByRole("link", { name: "演習ノート ↓" }).nth(7);
  await expect(bridgeNotebook).toHaveAttribute("href", "/Learning_Julia/notebooks/nb6-r.jl");
  const bridgeHref = await bridgeNotebook.getAttribute("href");
  const bridgeResponse = await page.request.get(new URL(bridgeHref, page.url()).href);
  expect(bridgeResponse.ok()).toBe(true);
  const bridgeText = await bridgeResponse.text();
  expect(bridgeText).toContain("R・Stan連携の演習ノート");
  expect(bridgeText).toContain("64文字にするだけでは一致しません");

  await page.getByRole("link", { name: "この先の学習ロードマップを見る" }).click();
  await expect(page).toHaveURL(/\/Learning_Julia\/roadmap\.html$/);
  await expect(page.getByRole("heading", { level: 1, name: "学習ロードマップ" })).toBeVisible();
  await expect(page.locator("#next-expansion, #strategic-horizons")).toHaveCount(0);
  await expect(page.locator("body")).not.toContainText("CHECK_PASS");
  const starts = page.getByRole("navigation", { name: "学び始める場所" });
  await expect(starts.getByRole("link", { name: /Rを使ったことがある/ })).toHaveAttribute("href", "./#course/r-first");
  await page.getByRole("link", { name: "← アプリにもどる" }).first().click();
  await expect(page.getByRole("heading", { level: 1, name: "はじめてのJulia" })).toBeVisible();
});

test("環境構築の案内とJITの検索結果から、実行時間の読み方にたどり着く", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto("./roadmap.html");
  await page.getByRole("link", { name: "最初の計算だけ遅いのはなぜ？" }).click();
  const main = page.getByRole("main");
  await expect(page).toHaveURL(/#lesson\/jit-first-run$/);
  await expectImageLoaded(main.locator('img[src$="/figures/jit-first-run.svg"]'));
  await main.getByRole("button", { name: "← レッスン一覧" }).click();
  await main.getByRole("searchbox", { name: "教材・関数名・統計用語で探す" }).fill("JIT");
  await main.getByRole("button", { name: /Juliaはなぜ速い？/ }).click();
  await main.getByRole("button", { name: "次へ →" }).click();
  await expect(main.getByRole("region", { name: "Juliaコード", exact: true })).toContainText("@time mean_rt(rt)");
  await main.getByRole("button", { name: "次へ →" }).click();
  await main.getByRole("button", { name: /参加者の平均反応時間/ }).click();
  await main.getByRole("button", { name: "次へ →" }).click();
  await expect(page).toHaveURL(/#lesson\/jit-first-run\/4$/);
  await expect(main.getByRole("heading", { level: 2 })).toHaveText("値は同じでも、型が変わったら？");
});

test("同じ入力型で3通りのゼロを試し、型推論の発展を飛ばして解答できる", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("./roadmap.html");
  await page.getByRole("link", { name: "返り値の型を予想する入門" }).click();
  const main = page.getByRole("main");
  await expect(main.getByRole("heading", { level: 1 })).toHaveText("0と0.0で何が変わる？ 型安定性とJIT");
  await page.goto("./#lesson/type-stability/5");
  await expectImageLoaded(main.locator('img[src$="/figures/typed-zero.svg"]'));
  await main.getByRole("button", { name: "次へ →" }).click();
  const fig = main.getByRole("figure", { name: "入力と返り値の型を比べる" });
  const select = (name) => fig.getByRole("button", { name, exact: true }).press("Space");
  const results = async (positive, zero, zeroType) => {
    const input = positive === "Float64" ? "40.0" : "40";
    await expect(fig.getByRole("listitem")).toHaveText([
      `差 ${input}遅れ ${input}${positive}`,
      `差 ${positive === "Float64" ? "0.0" : "0"}遅れ ${zero}${zeroType}`,
      `差 ${positive === "Float64" ? "-10.0" : "-10"}遅れ ${zero}${zeroType}`,
    ]);
    await expect(fig.getByRole("status")).toContainText(positive === zeroType ? "型は1つ" : "型は2つ");
  };
  await results("Float64", "0", "Int64");
  await select("0.0");
  await results("Float64", "0.0", "Float64");
  await select("zero(d)");
  await results("Float64", "0.0", "Float64");
  await select("Int64");
  await results("Int64", "0", "Int64");
  await select("0");
  await results("Int64", "0", "Int64");
  await select("0.0");
  await results("Int64", "0.0", "Float64");
  await page.addStyleTag({ content: "html { font-size: 200% !important }" });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await page.goto("./#lesson/type-stability/8");
  await main.getByRole("button", { name: "発展をとばして練習問題へ" }).click();
  await expect(page).toHaveURL(/#lesson\/type-stability\/10$/);
  await main.getByRole("button", { name: /初回のコンパイル時間/ }).click();
  await expect(main.getByText("クリア済み ✓", { exact: true })).toHaveCount(0);
  await main.getByRole("button", { name: /計算を最適化する手がかり/ }).click();
  await expect(main.getByText("クリア済み ✓", { exact: true })).toBeVisible();
});

test("二項GLMMで参加者・項目・符号化を切り替え、予測対象と区間を区別する", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 810 });
  await page.goto("./roadmap.html");
  await page.getByRole("link", { name: /sjPlotから学ぶGLMM/ }).click();
  const main = page.getByRole("main");
  const fig = main.getByRole("figure", { name: "二項GLMMの予測確率を比べる" });
  await expect(fig).toContainText("差 27.7ポイント");
  await fig.getByLabel("参加者").selectOption("2");
  await expect(fig).toContainText("観測は条件Bのみ");
  await expect(fig).toContainText("差 27.3ポイント");
  await fig.getByLabel("項目").selectOption("4");
  await expect(fig).toContainText("差 25.1ポイント");
  await fig.getByRole("button", { name: "-0.5 と 0.5" }).press("Space");
  await expect(fig).toContainText("切片 0.099 傾き 1.154");
  await fig.getByRole("button", { name: "-1 と 1" }).press("Enter");
  await expect(fig).toContainText("切片 0.099 傾き 0.577");
  for (const gap of ["25.1", "28.0", "24.1"]) {
    await expect(fig).toContainText(`差 ${gap}ポイント`);
  }
  await page.addStyleTag({ content: "html { font-size: 200% !important }" });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await main.getByRole("button", { name: "次へ →" }).click();
  await main.getByRole("button", { name: /ランダム効果を0に固定した行/ }).click();
  await expect(main.getByText("クリア済み ✓", { exact: true })).toHaveCount(0);
  await main.getByRole("button", { name: /選んだ参加者と項目の行/ }).click();
  await expect(main.getByText("クリア済み ✓", { exact: true })).toBeVisible();
  await page.goto("./#lesson/glmm-predictions/3");
  const link = main.getByRole("link", { name: /Juliaの実習ファイルを保存/ });
  await expect(link).toHaveAttribute("href", "/Learning_Julia/data/glmm-probabilities.jl");
  const download = page.waitForEvent("download");
  await link.click();
  expect((await download).suggestedFilename()).toBe("glmm-probabilities.jl");
  await page.goto("./#lesson/glmm-predictions/6");
  await expectImageLoaded(main.locator('img[src$="/figures/glmm-intervals.svg"]'));
});

test("2つの引数を切り替え、配列どうしの定義を加える前後を比べる", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 810 });
  await page.goto("./roadmap.html");
  await page.getByRole("link", { name: "数と配列で処理が変わる仕組み" }).click();
  const main = page.getByRole("main");
  await expect(main.getByRole("heading", { level: 1 })).toHaveText("同じ関数で処理が変わる？ 多重ディスパッチ入門");
  await page.goto("./#lesson/multiple-dispatch/4");
  const fig = main.getByRole("figure", { name: "引数の型とメソッド" });
  const status = fig.getByRole("status");
  const x = fig.getByRole("group", { name: /第1引数/ });
  const y = fig.getByRole("group", { name: /第2引数/ });
  const expectResult = async (call, method, value) => {
    await expect(status.locator("code")).toHaveText([call, method, value]);
  };
  await expectResult("gap(540, 500)", "gap(x::Real, y::Real) = x - y", "40");
  await y.getByRole("button", { name: /配列/ }).press("Enter");
  await expectResult("gap(540, [500, 550])", "gap(x::Real, y::AbstractVector) = x .- y", "[40, -10]");
  await x.getByRole("button", { name: /配列/ }).click();
  await expect(status).toContainText("MethodError");
  await fig.getByRole("button", { name: "4つ目を追加" }).press("Space");
  await expectResult("gap([510, 540], [500, 550])", "gap(x::AbstractVector, y::AbstractVector) = x - y", "[10, -10]");
  await page.addStyleTag({ content: "html { font-size: 200% !important }" });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await fig.getByRole("button", { name: "3つに戻す" }).click();
  await expect(status).toContainText("MethodError");
  await y.getByRole("button", { name: /数/ }).click();
  await expectResult("gap([510, 540], 500)", "gap(x::AbstractVector, y::Real) = x .- y", "[10, 40]");
  await page.goto("./#lesson/multiple-dispatch/7");
  await expectImageLoaded(main.locator('img[src$="/figures/dispatch-pairs.svg"]'));
});

test("同じ5試行の順序を切り替え、連続回数と最長記録を区別する", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 810 });
  await page.goto("./roadmap.html");
  await page.getByRole("link", { name: "forループとドット記法の使い分け" }).click();
  const main = page.getByRole("main");
  await expect(main.getByRole("heading", { level: 1 })).toHaveText("Juliaではなぜforループを使っていいの？");
  await page.goto("./#lesson/loops-broadcast/6");
  await expectImageLoaded(main.locator('img[src$="/figures/loop-runs.svg"]'));
  await main.getByRole("button", { name: "次へ →" }).click();
  const fig = main.getByRole("figure", { name: "連続回数を1試行ずつ追う" });
  const advance = fig.getByRole("button", { name: "1試行進める" });
  const status = fig.getByRole("status");
  const counts = async (current, best) => {
    await expect(status).toContainText(`今の連続回数${current} 回`);
    await expect(status).toContainText(`最長連続回数${best} 回`);
  };
  await counts(0, 0);
  for (const n of [1, 0, 1]) {
    await advance.press("Enter");
    await counts(n, 1);
  }
  await fig.getByRole("button", { name: /記録 B/ }).click();
  await counts(3, 3);
  await advance.click();
  await counts(0, 3);
  await expect(fig.getByText("500超", { exact: true })).toHaveCount(3);
  await expect(fig.getByText("500以下", { exact: true })).toHaveCount(1);
  await expect(status).toContainText("498.2");
  await advance.click();
  await expect(fig.getByRole("button", { name: "判定終了" })).toBeDisabled();
  await fig.getByRole("button", { name: /記録 A/ }).click();
  await counts(1, 1);
  await fig.getByRole("button", { name: "最初に戻す" }).press("Space");
  await counts(0, 0);
  await expect(fig.getByText("未判定")).toHaveCount(5);
  await page.addStyleTag({ content: "html { font-size: 200% !important }" });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test("配列を共有した場合とコピーした場合で元の平均がどう変わるかを操作して比べる", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("./roadmap.html");
  await page.getByRole("link", { name: "元の列を残して作業する方法" }).click();
  const main = page.getByRole("main");
  const next = main.getByRole("button", { name: "次へ →" });
  await next.click();
  await main.getByRole("button", { name: /512\.5$/ }).click();
  await expect(main.getByText("クリア済み ✓", { exact: true })).toHaveCount(0);
  await main.getByRole("button", { name: /500\.0$/ }).click();
  await expect(main.getByText("クリア済み ✓", { exact: true })).toBeVisible();
  for (let i = 0; i < 3; i++) await next.click();
  const diagram = main.getByRole("figure", { name: "配列の共有とコピーを比べる" });
  const shared = diagram.getByRole("group", { name: "work = rt" });
  const copied = diagram.getByRole("group", { name: "work = copy(rt)" });
  await expect(diagram.getByText("519.6")).toHaveCount(3);
  await diagram.getByRole("button", { name: "先頭を変える" }).press("Enter");
  await expect(shared.getByText("500.0")).toBeVisible();
  await expect(copied.getByText("512.5")).toBeVisible();
  await expect(copied.getByText("500.0")).toBeVisible();
  await expect(shared.getByText("517.1")).toBeVisible();
  await expect(copied.getByText("519.6")).toBeVisible();
  await expect(copied.getByText("517.1")).toBeVisible();
  await page.addStyleTag({ content: "html { font-size: 200% !important }" });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  const wrapped = await diagram.locator("strong, b, code").evaluateAll((labels) => labels
    .filter((el) => el.offsetHeight >= 2 * parseFloat(getComputedStyle(el).lineHeight))
    .map((el) => el.textContent));
  expect(wrapped).toEqual([]);
  await diagram.getByRole("button", { name: "変更前に戻す" }).press("Space");
  await expect(diagram.getByText("519.6")).toHaveCount(3);
  await expect(diagram.getByText("512.5")).toHaveCount(3);
  await expect(diagram.getByText("500.0", { exact: true })).toHaveCount(0);
});

test("R経験者はロードマップから書き方を比べ、2つのCSVを使って集計できる", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto("./roadmap.html");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await page.getByRole("link", { name: /Rを使ったことがある/ }).click();
  await expect(page).toHaveURL(/#course\/r-first$/);
  const main = page.getByRole("main");
  await expect(main.getByText("0 / 35 問", { exact: true })).toBeVisible();
  const course = main.getByRole("button", { name: "Rから始めるJulia (9)" });
  await expect(course).toHaveAttribute("aria-pressed", "true");
  await main.getByRole("button", { name: "コースをはじめる" }).click();
  await expect(page).toHaveURL(/#lesson\/variables-calculation$/);
  await expect(main.getByText("x <- 10", { exact: true })).toBeVisible();
  const home = main.getByRole("button", { name: "← レッスン一覧" });
  const next = main.getByRole("button", { name: "次へ →" });
  await home.click();
  await expect(page).toHaveURL(/#course\/r-first$/);
  await expect(course).toHaveAttribute("aria-pressed", "true");
  await main.getByRole("button", { name: /CSV.jl & DataFrames.jl 入門/ }).click();
  await expect(main.getByRole("link", { name: /rt_data.csv/ })).toHaveAttribute("href", "/Learning_Julia/data/rt_data.csv");
  await next.click();
  const rCode = main.getByRole("region", { name: "Rコード", exact: true });
  await expect(rCode).toBeVisible();
  await expect(rCode).toContainText('df <- read.csv("rt_data.csv")');
  await expect(main.getByRole("img", { name: /Rで同じCSV/ })).toBeVisible();
  await home.click();
  await main.getByRole("button", { name: /グループ集計と結合/ }).click();
  await expect(main.getByRole("link", { name: /participants.csv/ })).toHaveAttribute("href", "/Learning_Julia/data/participants.csv");
  await next.click();
  await expect(main.getByText(/約83ミリ秒/)).toBeVisible();
  for (let i = 0; i < 3; i += 1) await next.click();
  await expect(main.getByText(/as.logical/)).toBeVisible();
  await expect(main.getByText(/約80ミリ秒/)).toBeVisible();
  await home.click();
  await main.getByRole("button", { name: "コース選択を解除" }).click();
  await expect(main.getByText("0 / 360 問", { exact: true })).toBeVisible();
  await main.getByRole("button", { name: /Rを使ったことがある方へ/ }).click();
  await expect(page).toHaveURL(/#course\/r-first$/);
});

test("Juliaの実行画面とRの補足を狭い画面で開き、拡大後もキーで読める", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  const main = page.getByRole("main");
  const screen = (name) => main.locator(`img[src$="/screens/${name}.png"]`);
  for (const [url, topic] of [
    ["julia-introduction/3", "calc"], ["local-environment/4", "start"],
    ["array-copy/3", "share"], ["array-copy/4", "copy"], ["array-copy/10", "copy-column"],
    ["type-stability/3", "types"], ["type-stability/8", "inference"], ["type-stability/9", "inference-fixed"],
    ["multiple-dispatch/3", "dispatch"],
    ["loops-broadcast/2", "loop"], ["loops-broadcast/10", "loop-time"],
    ["jit-first-run/2", "jit"], ["jit-first-run/4", "jit-types"],
    ["local-environment/5", "pkg"], ["dataframes-introduction/2", "csv"], ["groupby-join/2", "mean"],
  ]) {
    await page.goto("./#lesson/" + url);
    const julia = screen("julia-" + topic);
    await julia.scrollIntoViewIfNeeded();
    await expectImageLoaded(julia);
    if (!["pkg", "jit-types", "copy", "loop-time", "inference", "inference-fixed"].includes(topic)) {
      const r = screen("r-" + topic);
      await expect(r).toBeHidden();
      await main.getByText("Rの書き方と比べる").press("Enter");
      await r.scrollIntoViewIfNeeded();
      await expectImageLoaded(r);
      await main.getByText("Rの書き方と比べる").click();
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  }
  await page.addStyleTag({ content: "html { font-size: 200% !important }" });
  await main.getByRole("button", { name: "Juliaの対話画面を拡大する" }).press("Enter");
  const region = main.getByRole("region", { name: "Juliaの対話画面の拡大画像" });
  await region.scrollIntoViewIfNeeded();
  await expect.poll(() => region.evaluate(el => el.scrollWidth > el.clientWidth)).toBe(true);
  await region.focus();
  await expect(region).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => region.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await main.getByRole("button", { name: /元の大きさに戻す/ }).click();
  await expect(region).toHaveCount(0);
});

test("通常のレッスンはRを知らなくても読め、必要なら補足を開ける", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto("./#lesson/arrays");
  const main = page.getByRole("main");
  const summary = main.getByText("Rの書き方と比べる");
  await expect(summary).toBeVisible();
  const code = main.getByText(/rt <- c\(512/);
  await expect(code).toBeHidden();
  await summary.press("Enter");
  await expect(code).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test("データの型では発展の3ページを飛ばして練習問題へ進める", async ({ page }) => {
  await page.goto("./#lesson/data-types/3");
  await page.getByRole("button", { name: "発展をとばして練習問題へ" }).click();
  await expect(page.getByRole("heading", { name: /練習問題 1/ })).toBeFocused();
  await expect(page).toHaveURL(/#lesson\/data-types\/7$/);
  await page.getByRole("button", { name: "← 前へ" }).click();
  await expect(page.getByText(/発展（任意）/)).toBeVisible();
});

test("発展編で結果の読み方と任意の実習を区別する", async ({ page }) => {
  await page.goto("./#lesson/mixed-models");
  const main = page.getByRole("main");
  await expect(main.locator("strong").filter({ hasText: "自分で試す（任意）" })).toBeVisible();
  await expect(main).not.toContainText("**");
  await expect(main.getByText("MixedModels.jl", { exact: true })).toBeVisible();
});

test("再現可能project補講から実行可能Tarをdownloadできる", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("button", { name: /再現可能な研究プロジェクト/ }).click();
  await expect(page.getByRole("heading", { level: 2, name: "共同研究者が自分のPCで同じ分析をするには？" })).toBeVisible();

  for (let i = 0; i < 18; i += 1) {
    await page.getByRole("button", { name: "次へ →" }).click();
  }
  await expect(page.getByRole("heading", { level: 2, name: "実行可能templateを展開し、clean runする" })).toBeVisible();

  const download = page.getByRole("link", { name: /研究用テンプレートを保存/ });
  await expect(download).toHaveAttribute(
    "href",
    "/Learning_Julia/templates/reproducible-study-template.tar"
  );
  const href = await download.getAttribute("href");
  const response = await page.request.get(new URL(href, page.url()).href);
  expect(response.ok()).toBe(true);
  const archive = await response.body();
  expect(archive.length).toBeGreaterThan(10_000);
  expect(archive.toString("utf8")).toContain("reproducible-study/README.md");
});

test("Git補講を遅延読込し、公開境界つきTarへ到達できる", async ({ page }) => {
  const lessonChunks = [];
  page.on("response", (response) => {
    if (/\/assets\/x03-git-research-history-[^/]+\.js$/.test(new URL(response.url()).pathname)) {
      lessonChunks.push(response.url());
    }
  });

  await page.goto("./");
  await page.getByRole("button", { name: /Gitで研究履歴と公開境界を管理する/ }).click();
  await expect(
    page.getByRole("heading", { level: 2, name: "Gitに残すファイルをどう選ぶ？" })
  ).toBeVisible();
  expect(lessonChunks, "Git補講だけのproduction chunkを取得する").toHaveLength(1);

  for (let i = 0; i < 19; i += 1) {
    await page.getByRole("button", { name: "次へ →" }).click();
  }
  await expect(
    page.getByRole("heading", { level: 2, name: "配布テンプレートで公開前の確認を練習する" })
  ).toBeVisible();
  const download = page.getByRole("link", { name: /公開用と非公開のデータを分けた研究用テンプレートを保存/ });
  await expect(download).toHaveAttribute(
    "href",
    "/Learning_Julia/templates/reproducible-study-template.tar"
  );
});

test("追加補講6本をそれぞれ遅延読込できる", async ({ page }) => {
  const loaded = new Set();
  page.on("response", (response) => {
    const match = new URL(response.url()).pathname.match(
      /\/assets\/(x0[4-9]-(?:reading-errors|text-processing|distribution-catalog|batch-csv-io|distribution-fit-diagnostics|observation-boundaries-dependence))-[^/]+\.js$/
    );
    if (match) loaded.add(match[1]);
  });

  const cases = [
    ["エラーメッセージの読み方", "エラーは、止まった理由を返す観測データ"],
    ["文字列処理", "文字列を整える前に、意味と原文を分ける"],
    ["分布のカタログ", "分布名の暗記ではなく、候補を絞る地図を作る"],
    ["複数CSVと分析成果物の入出力", "一括読込は、ファイルを多く開くことではない"],
    ["分布の推定と予測診断", "fitは結論ではなく、反証できる予測を作る入口"],
    ["観測境界・依存・混合分布", "見えなかった値と、境界に記録された値は違う"],
  ];

  await page.goto("./");
  for (const [lesson, heading] of cases) {
    await page.getByRole("button", { name: lesson }).click();
    await expect(page.getByRole("heading", { level: 2, name: heading })).toBeVisible();
    await page.getByRole("button", { name: "← レッスン一覧" }).click();
  }

  expect(loaded).toEqual(
    new Set([
      "x04-reading-errors",
      "x05-text-processing",
      "x06-distribution-catalog",
      "x07-batch-csv-io",
      "x08-distribution-fit-diagnostics",
      "x09-observation-boundaries-dependence",
    ])
  );
});

test("モバイル幅でもホームと教材を往復できる", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("./");
  await expect(page.getByRole("navigation", { name: "レッスンの目次" })).toBeHidden();
  await page.getByRole("button", { name: "レッスン1をはじめる" }).click();
  await expect(page.getByRole("heading", { level: 2, name: "Juliaへようこそ" })).toBeVisible();
  await page.getByRole("button", { name: "← レッスン一覧" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "はじめてのJulia" })).toBeVisible();
});

test("参加者向けP2研究previewを非掲載・合成データ限定で配布できる", async ({ page }) => {
  const requestedOrigins = new Set();
  page.on("request", (request) => requestedOrigins.add(new URL(request.url()).origin));

  await page.goto("./validation/p2-likelihood/ui-preview.html");
  await expect(page).toHaveTitle(/P2研究UI preview/);
  await expect(
    page.getByRole("heading", { level: 1, name: "選ばれた値と人数を一緒に読む" })
  ).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex,nofollow");
  await expect(page.locator('meta[name="referrer"]')).toHaveAttribute("content", "no-referrer");
  await expect(page.getByRole("note", { name: "参加者向けデータ利用案内" })).toContainText(
    "外部への送信、保存、analytics、session replayは行いません"
  );
  await expect(page.getByText("公開教材未登録", { exact: true })).toBeVisible();
  await expect(page.getByText("実計算API未配備", { exact: true })).toBeVisible();

  for (const [name, expected] of [
    ["JSON fixture", "learning-julia.p2.selection-count-report"],
    ["CSV fixture", "report_id,report_status"],
  ]) {
    const href = await page.getByRole("link", { name }).getAttribute("href");
    const response = await page.request.get(new URL(href, page.url()).href);
    expect(response.ok()).toBe(true);
    expect(await response.text()).toContain(expected);
  }

  await page.getByRole("button", { name: "合成requestで接続境界を確認" }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "合成fixtureへ明示的に切り替え" })
  ).toContainText("api_not_configured");
  expect([...requestedOrigins], "previewが外部originへ通信しない").toEqual([APP_ORIGIN]);

  await page.goto("./");
  await expect(page.locator('a[href*="validation/p2-likelihood"]')).toHaveCount(0);
});

test("埋め込みSVG図版・チートシート絞り込み・URLハッシュ直リンクと履歴同期が動作する", async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 800 });

  // 1. ステップ指定のURLハッシュ直リンクで該当ページとSVG図版が描画される
  await page.goto("./#lesson/exploratory-visualization/2");
  await expect(page.getByRole("heading", { level: 2, name: "ヒストグラム: 分布のかたち" })).toBeVisible();
  const histImg = page.locator("figure img");
  await expect(histImg).toBeVisible();
  await expect(histImg).toHaveAttribute("src", /figures\/rt-hist\.svg$/);
  await expectImageLoaded(histImg);

  // 2. レッスン内の「次へ」は replaceState でハッシュを更新する
  await page.getByRole("button", { name: "次へ →" }).click();
  await expect(page).toHaveURL(/#lesson\/exploratory-visualization\/3$/);
  await page.getByRole("button", { name: "次へ →" }).click();
  await expect(page).toHaveURL(/#lesson\/exploratory-visualization\/4$/);
  const boxImg = page.locator("figure img");
  await expect(boxImg).toHaveAttribute("src", /figures\/rt-box\.svg$/);
  await expectImageLoaded(boxImg);

  // 3. チートシートへの遷移・カテゴリ絞り込み・ブラウザ戻るでの復帰
  await page.getByRole("button", { name: "← レッスン一覧" }).click();
  await expect(page).toHaveURL(/\/Learning_Julia\/$/);
  await page.getByRole("button", { name: "チートシート", exact: true }).click();
  await expect(page).toHaveURL(/#cheat$/);

  const filterGroup = page.getByRole("group", { name: "カテゴリ絞り込み" });
  await filterGroup.getByRole("button", { name: "可視化・統計・モデル" }).click();
  await expect(page.getByRole("heading", { level: 2, name: "回帰・GLM・混合効果モデル" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "表示" })).toHaveCount(0);

  await filterGroup.getByRole("button", { name: "高速化・並列・独自推定" }).click();
  await expect(page.getByRole("heading", { level: 2, name: "型安定性とメモリ割当(中級)" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "MCMC・HMCと収束診断(上級)" })).toBeVisible();

  await page.goBack();
  await expect(page.getByRole("heading", { level: 1, name: "はじめてのJulia" })).toBeVisible();
  await expect(page.getByText(/中級編8本/)).toBeVisible();
  await expect(page.getByText(/上級編8本/)).toBeVisible();

  // 4. 中級編・上級編・順序多項・カイ二乗／MCA・機械学習／SciML・可視化／診断図へハッシュ直リンクし、埋め込みSVG図版を確認する
  await page.goto("./#lesson/custom-likelihood-optimization/5");
  await expect(
    page.getByRole("heading", { level: 2, name: "対称なWald区間と、非対称なプロファイル尤度区間" })
  ).toBeVisible();
  const profImg = page.locator("figure img");
  await expect(profImg).toHaveAttribute("src", /figures\/profile-vs-wald\.svg$/);
  await expectImageLoaded(profImg);

  await page.goto("./#lesson/mcmc-metropolis-hmc/3");
  await expect(
    page.getByRole("heading", { level: 2, name: "HMCとLeapfrog積分：対数事後密度の勾配に沿って遠くまで滑走する" })
  ).toBeVisible();
  const hmcImg = page.locator("figure img");
  await expect(hmcImg).toHaveAttribute("src", /figures\/rwmh-vs-hmc\.svg$/);
  await expectImageLoaded(hmcImg);

  await page.goto("./#lesson/categorical-outcomes/2");
  await expect(
    page.getByRole("heading", { level: 2, name: "二項、順序、多項を数式で見分ける" })
  ).toBeVisible();
  const ordImg = page.locator("figure img");
  await expect(ordImg).toHaveAttribute("src", /figures\/ordinal-vs-multinomial\.svg$/);
  await expectImageLoaded(ordImg);

  await page.goto("./#lesson/hierarchical-ordinal-choice/4");
  await expect(
    page.getByRole("heading", { level: 2, name: "多値離散選択のIIA仮定（赤バス・青バス問題）と混合ロジット" })
  ).toBeVisible();
  const iiaImg = page.locator("figure img");
  await expect(iiaImg).toHaveAttribute("src", /figures\/iia-vs-mixed-logit\.svg$/);
  await expectImageLoaded(iiaImg);

  await page.goto("./#lesson/scale-aware-association/10");
  await expect(
    page.getByRole("heading", { level: 2, name: "R×C表: 全体の関連と、どのセルが寄与したかを分ける" })
  ).toBeVisible();
  const mosaicImg = page.locator("figure img");
  await expect(mosaicImg).toHaveAttribute("src", /figures\/contingency-mosaic-residuals\.svg$/);
  await expectImageLoaded(mosaicImg);

  await page.goto("./#lesson/correspondence-analysis-mca/3");
  await expect(
    page.getByRole("heading", { level: 2, name: "MCAの落とし穴：馬蹄形効果（Guttman arch）と補助カテゴリの投影" })
  ).toBeVisible();
  const mcaImg = page.locator("figure img");
  await expect(mcaImg).toHaveAttribute("src", /figures\/mca-biplot-arch\.svg$/);
  await expectImageLoaded(mcaImg);

  await page.goto("./#lesson/regularization-trees-cv/2");
  await expect(
    page.getByRole("heading", { level: 2, name: "Lassoの共線性不安定と、分割前の事前スクリーニングが生むリーク" })
  ).toBeVisible();
  const lassoImg = page.locator("figure img");
  await expect(lassoImg).toHaveAttribute("src", /figures\/lasso-path-leakage\.svg$/);
  await expectImageLoaded(lassoImg);

  await page.goto("./#lesson/em-neural-sciml/3");
  await expect(
    page.getByRole("heading", { level: 2, name: "Juliaの独壇場：科学機械学習（SciML）とハイブリッド微分方程式（UDE）" })
  ).toBeVisible();
  const udeImg = page.locator("figure img");
  await expect(udeImg).toHaveAttribute("src", /figures\/sciml-hybrid-ude\.svg$/);
  await expectImageLoaded(udeImg);

  await page.goto("./#lesson/uncertainty-visualization/4");
  await expect(
    page.getByRole("heading", { level: 2, name: "同じ平均とSEでも、データは同じではない" })
  ).toBeVisible();
  const rainImg = page.locator("figure img");
  await expect(rainImg).toHaveAttribute("src", /figures\/unimodal-vs-bimodal-raincloud\.svg$/);
  await expectImageLoaded(rainImg);

  await page.goto("./#lesson/makie-aog-multifacet/2");
  await expect(
    page.getByRole("heading", { level: 2, name: "反復測定・対応データの可視化：群間エラーバーが隠す個人内変化" })
  ).toBeVisible();
  const spagImg = page.locator("figure img");
  await expect(spagImg).toHaveAttribute("src", /figures\/paired-spaghetti-linkband\.svg$/);
  await expectImageLoaded(spagImg);

  await page.goto("./#lesson/diagnostic-phase-visualization/3");
  await expect(
    page.getByRole("heading", { level: 2, name: "動的システムの位相平面（Phase Portrait）・ヌルクライン・セパラトリクス" })
  ).toBeVisible();
  const phaseImg = page.locator("figure img");
  await expect(phaseImg).toHaveAttribute("src", /figures\/phase-portrait-calibration\.svg$/);
  await expectImageLoaded(phaseImg);

  await page.goto("./#lesson/daily-workflow-tools/1");
  await expect(
    page.getByRole("heading", { level: 2, name: "最初の結果を待つ時間（TTFX）とRevise.jlの使い方" })
  ).toBeVisible();
  const workflowImg = page.locator("figure img");
  await expect(workflowImg).toHaveAttribute("src", /figures\/workflow-revise-test-loop\.svg$/);
  await expectImageLoaded(workflowImg);

  await page.goto("./#lesson/julia-introduction/1");
  const introImg = page.locator("figure img");
  await expect(introImg).toHaveAttribute("src", /figures\/why-julia-two-language\.svg$/);
  await expectImageLoaded(introImg);

  await page.goto("./#lesson/why-julia-visualized/2");
  const fusionImg = page.locator("figure img");
  await expect(fusionImg).toHaveAttribute("src", /figures\/julia-loop-fusion-scaling\.svg$/);
  await expectImageLoaded(fusionImg);

  await page.goto("./#lesson/why-julia-visualized/3");
  const vcurveImg = page.locator("figure img");
  await expect(vcurveImg).toHaveAttribute("src", /figures\/julia-composability-ad-vcurve\.svg$/);
  await expectImageLoaded(vcurveImg);

  // 5. 新設した統計・混合モデル・DDM図版と長尺レッスンの段階的演習配置（「説明を読み直す」）を確認する
  await page.goto("./#lesson/sampling-distributions/4");
  const cltImg = page.locator("figure img");
  await expect(cltImg).toHaveAttribute("src", /figures\/sampling-clt-se\.svg$/);
  await expectImageLoaded(cltImg);

  await page.goto("./#lesson/mixed-models/7");
  await expect(page.locator("summary", { hasText: /説明を読み直す: 擬似反復は特にbetween効果を壊す/ })).toBeVisible();

  await page.goto("./#lesson/mixed-models/9");
  const lmmImg = page.locator("figure img");
  await expect(lmmImg).toHaveAttribute("src", /figures\/lmm-random-slopes-shrinkage\.svg$/);
  await expectImageLoaded(lmmImg);

  await page.goto("./#lesson/evidence-accumulation-ddm/3");
  const ddmImg = page.locator("figure img");
  await expect(ddmImg).toHaveAttribute("src", /figures\/ddm-paths-rt-dist\.svg$/);
  await expectImageLoaded(ddmImg);

  await page.goto("./#lesson/linear-model-unification/1");
  const glmImg = page.locator("figure img");
  await expect(glmImg).toHaveAttribute("src", /figures\/glm-unification-ttest-anova-lm\.svg$/);
  await expectImageLoaded(glmImg);

  await page.goto("./#lesson/reshape-import/1");
  const reshapeImg = page.locator("figure img");
  await expect(reshapeImg).toHaveAttribute("src", /figures\/wide-to-long-reshape\.svg$/);
  await expectImageLoaded(reshapeImg);

  await page.goto("./#lesson/arrays/2");
  const arrImg = page.locator("figure img");
  await expect(arrImg).toHaveAttribute("src", /figures\/arrays-1based-indexing-push\.svg$/);
  await expectImageLoaded(arrImg);

  await page.goto("./#lesson/groupby-join/2");
  const grpImg = page.locator('figure img[src$=".svg"]');
  await expect(grpImg).toHaveAttribute("src", /figures\/groupby-combine-leftjoin\.svg$/);
  await expectImageLoaded(grpImg);
});

test("Rのパッケージと関数名を組み合わせ、対訳から補講に移る", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 810 });
  await page.goto("./#toolkit");
  const main = page.getByRole("main");
  const pkg = main.getByRole("combobox", { name: "Rのパッケージで絞り込む" });
  const query = main.getByRole("searchbox");
  await pkg.selectOption("dplyr");
  await query.fill("group_by");
  await expect(main.getByRole("heading", { name: /TidierData.jl/ })).toBeVisible();
  await expect(main.getByRole("link", { name: /練習用CSVを保存/ })).toHaveAttribute("href", /data\/rt_data\.csv$/);
  await pkg.selectOption("sjPlot");
  await expect(main.getByText("条件に一致する対訳が見つかりませんでした。")).toBeVisible();
  await main.getByRole("button", { name: "絞り込みと検索をリセット" }).click();
  await expect(pkg).toHaveValue("");
  await expect(query).toHaveValue("");
  await pkg.selectOption("tidyverse");
  await query.fill("TidierData");
  await page.addStyleTag({ content: "html { font-size: 200% !important }" });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await main.getByRole("button", { name: /関連レッスン「Rのdplyr/ }).click();
  await expect(page).toHaveURL(/#lesson\/tidyverse-julia$/);
  await page.goto("./#lesson/tidyverse-julia/4");
  await expectImageLoaded(main.locator('img[src$="/figures/tidy-rows.svg"]'));
});

test("コード修正を探し、配布される元のコードと修正後の出力を確認できる", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("./");
  const main = page.getByRole("main");
  await main.getByRole("button", { name: "コード修正の問題を探す" }).click();
  await expect(main.getByRole("link", { name: /のコード修正/ })).toHaveCount(19);
  await main.getByRole("searchbox").fill("コード修正 欠損値");
  await main.getByRole("link", { name: "辞書と欠損値のコード修正 1" }).click();
  await expect(page).toHaveURL(/#lesson\/dict-missing\/8$/);
  await expect(main.getByText("340.0", { exact: true })).toBeVisible();
  await expect(main.getByText("修正後の出力")).toHaveCount(0);
  const input = main.getByRole("textbox");
  await input.fill("rt");
  await input.press("Enter");
  await expect(input).toHaveAttribute("aria-invalid", "true");
  await expect(main.getByText("修正後の出力")).toHaveCount(0);
  await input.fill("skipmissing(rt)");
  await input.press("Enter");
  await expect(main.getByText("510.0", { exact: true })).toBeVisible();
  await main.getByText("手元のJuliaで直す（.jl）").click();
  const file = main.getByRole("link", { name: /修正前のコードを保存/ });
  await expect(file).toHaveAttribute("download", "repair-dict-missing-4.jl");
  const original = decodeURIComponent(await file.getAttribute("href"));
  expect(original).toContain("println(mean(coalesce.(rt, 0)))");
  expect(original).not.toContain("skipmissing(rt)");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test("コード修正は元の誤りから始まり訂正後の式が表示される", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 810 });
  const main = page.getByRole("main");
  for (const [step, initial, answer, preview] of [
    [4, ":cond", "[:id,:cond]", "[:id, :cond]"],
    [6, "100", "1000", "ms / 1000"],
  ]) {
    await page.goto("./#lesson/readable-julia/" + step);
    const input = main.getByRole("textbox");
    await expect(input).toHaveValue(initial);
    await input.press("Enter");
    await expect(input).toHaveAttribute("aria-invalid", "true");
    await expect(main.getByText("クリア済み ✓", { exact: true })).toHaveCount(0);
    await input.fill(answer);
    const code = main.getByRole("region", { name: "Juliaコード", exact: true }).first();
    await expect(code).toContainText(answer);
    await input.press("Enter");
    await expect(code).toContainText(preview);
    await expect(main.getByText("クリア済み ✓", { exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  }
});

test("ホームとチートシートで関数名・用語検索から遅延読込を保ったまま教材と構文へ到達できる", async ({ page }) => {
  const loadedLessonChunks = [];
  page.on("response", (response) => {
    const m = new URL(response.url()).pathname.match(
      /\/assets\/((?:l\d+|m0\d|a0\d|b0\d|x\d+)-[^/]+)-[A-Za-z0-9_-]+\.js$/
    );
    if (m) loadedLessonChunks.push(m[1]);
  });

  await page.setViewportSize({ width: 900, height: 800 });
  await page.goto("./");

  const homeSearch = page.getByRole("searchbox", { name: "教材・関数名・統計用語で探す" });
  await homeSearch.fill("@views");

  await expect(page.getByRole("status")).toContainText("レッスン 1 件・チートシート 1 件が一致");
  await expect(page.getByRole("button", { name: /型安定性とメモリ割当/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /Juliaってなに\?/ })).toHaveCount(0);
  expect(loadedLessonChunks, "ホーム検索だけでは教材本文chunkを取得しない").toHaveLength(0);

  // 320px・文字200%でも検索バーと結果表示が横スクロールを起こさない
  await page.setViewportSize({ width: 320, height: 800 });
  await page.evaluate(() => { document.documentElement.style.fontSize = "200%"; });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.evaluate(() => { document.documentElement.style.fontSize = "100%"; });
  await page.setViewportSize({ width: 900, height: 800 });

  // 検索語を引き継いでチートシートを開く
  await page.getByRole("button", { name: "チートシートで開く →" }).click();
  await expect(page).toHaveURL(/#cheat$/);
  const cheatSearch = page.getByRole("searchbox", { name: "関数名・書き方で絞り込み" });
  await expect(cheatSearch).toHaveValue("@views");
  await expect(page.getByRole("status")).toContainText("1 カード・1 行が一致");
  await expect(page.locator("code").filter({ hasText: "@views X[:, j]" })).toBeVisible();
  await expect(page.locator("code").filter({ hasText: "println(x)" })).toHaveCount(0);

  // クリアで全件復帰し、検索欄へフォーカスが戻る
  await page.getByRole("button", { name: "クリア" }).click();
  await expect(cheatSearch).toHaveValue("");
  await expect(cheatSearch).toBeFocused();
  await expect(page.locator("code").filter({ hasText: "println(x)" })).toBeVisible();

  // ホームへ戻り、検索結果から目的のレッスンだけを遅延読込する
  await page.getByRole("button", { name: "← もどる" }).click();
  const homeSearchAgain = page.getByRole("searchbox", { name: "教材・関数名・統計用語で探す" });
  await homeSearchAgain.fill("カルマン");
  await expect(page.getByRole("status")).toContainText("レッスン 1 件");
  await page.getByRole("button", { name: /状態空間モデルとカルマンフィルタ/ }).click();
  await expect(
    page.getByRole("heading", { level: 2, name: "時系列のギザギザは「本当に変化した」のか「測定誤差」なのか" })
  ).toBeVisible();
  expect(loadedLessonChunks).toEqual(["a03-state-space-kalman"]);
});

test("交互作用の尺度と報告する集団を替え、表・本文・配布物で比較方向をそろえる", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 840 });
  await page.goto("./#lesson/interaction-report");
  const main = page.getByRole("main");
  const fig = main.locator("figure");
  await expect(fig).toContainText("15ポイント");
  await main.getByRole("button", { name: "オッズ比", exact: true }).click();
  await expect(fig.getByText(/3倍/)).toHaveCount(2);
  await expect(main.getByRole("link", { name: /Interactions and polynomials/ }))
    .toHaveAttribute("href", "https://marginaleffects.com/chapters/interactions.html");
  for (const file of ["interaction-report.jl", "interaction-report.R"]) {
    const href = await main.locator('a[download="' + file + '"]').getAttribute("href");
    expect(decodeURIComponent(href)).toContain("condition * experienced");
  }
  await page.goto("./#lesson/interaction-report/7");
  await expect(main.getByRole("link", { name: /10.15195/ })).toHaveAttribute("href", "https://doi.org/10.15195/v6.a4");
  await page.goto("./#lesson/interaction-report/10");
  await expect(main.getByRole("link", { name: /BibTeX/ })).toHaveAttribute("href", /data\/model-reading\.bib$/);
  const report = main.getByRole("region", { name: /条件と構成比/ });
  await expect(report.getByRole("table")).toContainText("8.3〜25.7");
  await report.getByText("平均する順番を比べる").click();
  const averages = report.locator("details");
  await expect(averages).toContainText("B − A は17.0ポイント");
  await expect(averages).toContainText("B − A は19.4ポイント");
  await report.getByRole("button", { name: "A − B" }).click();
  await expect(averages).toContainText("A − B は−19.4ポイント");
  await expect(report.getByRole("table")).toContainText("−26.6〜6.6");
  await report.getByRole("slider").press("End");
  await expect(averages.getByText("A − B は−15.0ポイント")).toHaveCount(2);
  await expect(averages).toContainText("2通りの予測は一致");
  await expect(report).toContainText("平均の確率差（A − B）は−15.0ポイント");
  const link = report.getByRole("link", { name: /結果表をCSV/ });
  expect(decodeURIComponent(await link.getAttribute("href"))).toContain(",1,A-B");
  await report.getByRole("button", { name: "Juliaの例に戻す" }).click();
  await expect(report).toContainText("平均の確率差（B − A）は17.0ポイント");
  await page.addStyleTag({ content: "html { font-size: 200% !important }" });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await main.getByRole("link", { name: /関連する補講へ/ }).click();
  await expect(main.getByRole("heading", { level: 1 })).toContainText("sjPlot");
});

test("Rの作図関数から図と実行ファイルを開き、作図レシピのURLを再利用できる", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 760 });
  await page.goto("./#toolkit");
  const main = page.getByRole("main");
  await main.getByRole("combobox").selectOption("ggplot2");
  await main.getByRole("searchbox").fill("geom_errorbar");
  await main.getByRole("button", { name: /完成図と作図レシピ/ }).click();
  await expect(page).toHaveURL(/#toolkit\/recipes\/difference-ci$/);
  await page.reload();
  const recipe = main.locator("article");
  await expectImageLoaded(recipe.locator("figure img"));
  await expect(recipe.getByRole("link", { name: /練習用CSV/ })).toHaveAttribute("href", /data\/rt_data\.csv$/);
  await expect(recipe).toContainText('include("starter_12_difference_ci.jl")');
  await expect(recipe).toContainText('Pkg.add(["CSV","DataFrames","Distributions","CairoMakie"])');
  const href = await recipe.getByRole("link", { name: /\.jl ファイルを保存/ }).getAttribute("href");
  expect(decodeURIComponent(href)).toContain('save("difference_ci.pdf"');
  await main.getByRole("button", { name: /14\. 二項回帰/ }).click();
  await expect(page).toHaveURL(/#toolkit\/recipes\/probability-band$/);
  await expectImageLoaded(recipe.locator('img[src$="probability_band.png"]'));
  await expect(recipe.getByRole("link", { name: /練習用CSV/ })).toHaveCount(0);
  await page.addStyleTag({ content: "html { font-size: 200% !important }" });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test("REPLプロンプト除去コピーと逆引き・スターターレシピ画面が320px・200%拡大を含め動作する", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.setViewportSize({ width: 900, height: 800 });
  await page.goto("./#lesson/julia-introduction/3");

  const copyBtn = page.getByRole("button", { name: "Juliaコードをプロンプト除去してコピー" });
  await expect(copyBtn).toBeVisible();
  await copyBtn.click();
  await expect(page.getByRole("button", { name: "Juliaコードをコピー済み" })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("1 + 1");

  // ホームからRの関数名(pivot_longer)で検索し、逆引き対訳へ遷移する
  await page.goto("./");
  const homeSearch = page.getByRole("searchbox", { name: "教材・関数名・統計用語で探す" });
  await homeSearch.fill("pivot_longer");
  await page.getByRole("button", { name: /逆引き対訳の一致を見る/ }).click();

  await expect(page).toHaveURL(/#toolkit$/);
  await expect(page.getByRole("heading", { level: 1, name: "Julia 逆引き・スターターレシピ" })).toBeFocused();
  await expect(page.getByRole("status")).toContainText("1 件の対訳が一致");
  await expect(
    page.getByRole("heading", { level: 2, name: "横持ち ⇄ 縦持ちの変換（pivot_longer / melt / stack）" })
  ).toBeVisible();

  await page.setViewportSize({ width: 320, height: 800 });
  await page.evaluate(() => { document.documentElement.style.fontSize = "200%"; });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.evaluate(() => { document.documentElement.style.fontSize = "100%"; });
  await page.setViewportSize({ width: 900, height: 800 });

  // 目的別スターターレシピへ切り替え、.jl保存リンクと320px・文字200%の横幅収まりを確認する
  await page.getByRole("button", { name: /目的別スターターレシピ/ }).click();
  await expect(page).toHaveURL(/#toolkit\/recipes$/);
  const dlLink = page.getByRole("link", { name: /starter_01_csv_summary\.jl/ });
  await expect(dlLink).toHaveAttribute("download", "starter_01_csv_summary.jl");

  await page.setViewportSize({ width: 320, height: 800 });
  await page.evaluate(() => { document.documentElement.style.fontSize = "200%"; });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.evaluate(() => { document.documentElement.style.fontSize = "100%"; });
  await page.setViewportSize({ width: 900, height: 800 });

  // 「なぜJulia？」対話プロットへ切り替え、タスク変更で誠実な比較ステータスとSVGが更新され320px・200%でも収まることを確認
  await page.getByRole("button", { name: "なぜJulia？（対話プロット）" }).click();
  await expect(page).toHaveURL(/#why-julia$/);
  await expect(page.getByRole("img", { name: /累積待ち時間比較プロット/ })).toBeVisible();
  await page.getByRole("button", { name: /既存C\/BLAS関数の1回呼び出し/ }).click();
  await expect(page.getByRole("status")).toContainText("同じBLASを呼ぶ行列積");

  await page.setViewportSize({ width: 320, height: 800 });
  await page.evaluate(() => { document.documentElement.style.fontSize = "200%"; });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.evaluate(() => { document.documentElement.style.fontSize = "100%"; });
  await page.setViewportSize({ width: 900, height: 800 });

  // ホームの目的別コース絞り込みと、レッスン末尾からのスターターレシピ直結を確認する
  await page.getByRole("button", { name: "← もどる" }).click();
  const pathGroup = page.getByRole("group", { name: "目的別コース・進捗絞り込み" });
  await pathGroup.getByRole("button", { name: "最短・実データ入門 (14)" }).click();
  await expect(page.getByText(/（0 \/ 14 修了）/)).toBeVisible();
  await expect(page.getByRole("button", { name: /このコースを進める →/ })).toBeVisible();
  await pathGroup.getByRole("button", { name: "すべて (87)" }).click();

  await page.goto("./#lesson/julian-design-patterns/2");
  const mdImg = page.locator("figure img");
  await expect(mdImg).toHaveAttribute("src", /figures\/extra-multiple-dispatch-composability\.svg$/);
  await expectImageLoaded(mdImg);

  await page.goto("./#lesson/logistic-regression/99");
  await expect(page.getByText("この単元の実践ツール・手元演習")).toBeVisible();
  await expect(page.getByRole("link", { name: /Pluto演習ノート \(nb4-model\.jl\)/ })).toBeVisible();
  await page.getByRole("button", { name: /スターターレシピ: starter_03_logistic_glm\.jl/ }).click();
  await expect(page).toHaveURL(/#toolkit\/recipes\/glm-link-band$/);
  await expect(
    page.getByRole("heading", { level: 2, name: "3. ロジスティック回帰・オッズ比・平均成功確率の95%信頼区間" })
  ).toBeVisible();
});

test("GAMMの観測平均・条件差・第5試行からの変化を同じ試行で比較する", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 840 });
  await page.goto("./#lesson/gamm-curves");
  const main = page.getByRole("main");
  const fig = main.getByRole("figure", { name: "試行ごとの予測を比べる" });
  await expect(fig).toContainText("A 599.1 ms　B 560.7 ms");
  await expect(fig).toContainText("596.7 ms（21人）");
  await fig.getByRole("checkbox").uncheck();
  await expect(fig).not.toContainText("596.7 ms");
  await expect(main.getByRole("link", { name: /gamm-grid.csv/ })).toHaveAttribute("href", /data\/gamm-grid\.csv$/);
  for (const file of ["gamm-curves.jl", "gamm-curves.R"]) {
    const href = await main.locator('a[download="' + file + '"]').getAttribute("href");
    expect(decodeURIComponent(href)).toContain("gamm-grid.csv");
  }
  await fig.getByRole("button", { name: "条件差", exact: true }).click();
  await expect(fig).toContainText("−46.0〜−30.8 ms");
  await fig.getByRole("button", { name: "第50試行へ" }).click();
  await expect(fig).toContainText("−9.9〜5.0 ms");
  await fig.getByRole("button", { name: "第5試行からの変化" }).click();
  await expect(fig).toContainText("27.9〜44.0 ms");
  await fig.getByRole("button", { name: "第5試行へ" }).click();
  await expect(fig).toContainText("変化は常に0");
  await fig.getByRole("slider").press("End");
  await expect(fig).toContainText("第60試行の予測");
  await page.goto("./#lesson/gamm-curves/10");
  await expect(fig).toContainText("差の変化は 36.0 ms");
  await page.addStyleTag({ content: "html { font-size: 200% !important }" });
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test("視線計測の実習を選び、本文と同じ表・スクリプトを開ける", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 850 });
  await page.goto("./");
  await page.getByRole("group", { name: "目的別コース・進捗絞り込み" })
    .getByRole("button", { name: "視線計測と瞳孔径 (10)" }).click();
  await expect(page.getByText(/（0 \/ 10 修了）/)).toBeVisible();
  const main = page.getByRole("main");
  for (const [id, file] of [["eye-samples", "gaze-pupil.csv"], ["reading-times", null],
    ["visual-world", "visual-world.csv"], ["pupil-baseline", "gaze-pupil.csv"], ["pupil-gamm", "pupil-gamm.csv"]]) {
    await page.goto("./#lesson/" + id);
    for (const ext of ["jl", "R"]) {
      const href = await main.locator('a[download="' + id + '.' + ext + '"]').getAttribute("href");
      const text = decodeURIComponent(href);
      expect(text).toContain(ext === "jl" && file ? file : "# ");
    }
    if (file) {
      const href = await main.getByRole("link", { name: new RegExp(file) }).getAttribute("href");
      expect(href).toContain("/data/" + file);
      expect((await page.request.get(href)).ok()).toBeTruthy();
    }
  }
  await page.goto("./#lesson/pupil-gamm/4");
  await expect(main.getByRole("link", { name: /BibTeX/ })).toBeVisible();
  await expect(main.getByText(/指定した時刻の差/)).toBeVisible();
});

test("視線と瞳孔径の図で時刻を動かし、予測表の値と区間を読める", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  const main = page.getByRole("main");
  const slider = main.getByRole("slider", { name: "語の開始からの時間（ms）" });
  const result = main.locator('figure [aria-live="polite"]');
  await page.goto("./#lesson/visual-world/3");
  await expect(slider).toHaveValue("800");
  await expect(result).toContainText("23.8 ポイント");
  await slider.press("Home");
  await expect(result).toContainText("−1.7 ポイント");
  await main.getByRole("button", { name: "800 msに戻す" }).click();
  await expect(slider).toHaveValue("800");
  await page.goto("./#lesson/pupil-gamm/4");
  await expect(result).toContainText("0.056〜0.075 mm");
  await slider.press("End");
  await expect(slider).toHaveValue("2000");
  await expect(result).toContainText("−0.010〜0.014 mm");
  await page.addStyleTag({ content: "html { font-size: 200% !important }" });
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});
