import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";

async function download(page, name, filename) {
  const pending = page.waitForEvent("download");
  await page.getByText(name, { exact: true }).click();
  const file = await pending;
  expect(file.suggestedFilename()).toBe(filename);
  return readFileSync(await file.path(), "utf8");
}

test("研究実習で誤答を直し、3人分の報告と両言語のコードを保存できる", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  const main = page.getByRole("main");
  const button = (name) => main.getByRole("button", { name });
  const choose = (name) => main.getByRole("radio", { name }).check();
  const step = async (name) => {
    await expect(main.getByRole("heading", { name, level: 2 })).toBeFocused();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    const zoom = await page.addStyleTag({ content: "html { font-size: 200% !important }" });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    if (await main.getByRole("table").count()) {
      const region = main.getByRole("region").filter({ has: page.getByRole("table") });
      await region.press("ArrowRight");
      await expect.poll(() => region.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
    }
    if (await main.getByRole("figure").count()) {
      const bars = main.locator("figure [aria-hidden] > span");
      await expect(bars).toHaveCount(3);
      const widths = await bars.evaluateAll((els) => els.map((el) => el.getBoundingClientRect().width));
      expect(widths[0]).toBeGreaterThan(0);
      expect(widths[1]).toBeGreaterThan(widths[0]);
      expect(widths[2]).toBeGreaterThan(widths[1]);
    }
    await zoom.evaluate((style) => style.remove());
  };
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("./");
  const total = main.getByText("0 / 360 問", { exact: true });
  await expect(total).toBeVisible();
  await main.getByRole("link", { name: /反応時間の研究実習/ }).click();
  await expect(page).toHaveURL(/#study\/rt$/);
  await step(/文字と色/);
  await button(/試行を数える/).click();
  await expect(main.getByRole("alert")).toContainText("予想");
  await choose(/^一致のほうが長い/);
  await choose(/正解試行のみ/);
  await button(/試行を数える/).click();
  await step(/表の1行/);
  await button(/条件ごとにまとめる/).click();
  await expect(main.getByRole("alert")).toContainText("人数");
  await expect(main.getByRole("row")).toHaveCount(13);
  await main.getByText("JuliaとRで行を選ぶ").click();
  await expect(main.getByRole("region", { name: "Juliaコード" })).toContainText("df[df.correct, :]");
  await expect(main.getByRole("region", { name: "Rコード", exact: true })).toContainText("as.logical");
  await main.getByText("JuliaとRで行を選ぶ").click();
  await expect(main.getByText("誤答・除外")).toHaveCount(2);
  await main.getByLabel(/参加者は何人/).fill("12");
  await button(/条件ごとにまとめる/).click();
  await expect(main.getByRole("alert")).toContainText("IDの種類");
  await main.getByLabel(/参加者は何人/).fill("３");
  await main.getByLabel(/何件/).fill("12");
  await button(/条件ごとにまとめる/).click();
  await expect(main.getByRole("alert")).toContainText("除外");
  await main.getByLabel(/何件/).fill("１０");
  await button(/条件ごとにまとめる/).click();
  await step(/同じ人の中/);
  await choose(/条件だけ/);
  await button(/3人の結果を見る/).click();
  await expect(main.getByRole("alert")).toContainText("混ざります");
  await choose(/参加者と条件/);
  await button(/3人の結果を見る/).click();
  await expect(main.getByRole("alert")).toContainText("差を入力");
  await main.getByLabel(/P01の差/).fill("−55.05");
  await button(/3人の結果を見る/).click();
  await expect(main.getByRole("alert")).toContainText("逆");
  await main.getByLabel(/P01の差/).fill("５５．０５");
  await main.getByLabel(/P01の差/).press("Enter");
  await step(/どこまで言える/);
  await expect(main.getByRole("figure")).toContainText("104.55");
  await main.getByText("JuliaとRで差を求める").click();
  await expect(main.getByRole("region", { name: "Juliaコード" })).toContainText("paired.incong .- paired.cong");
  await expect(main.getByRole("region", { name: "Rコード", exact: true })).toContainText("tapply");
  await main.getByText("JuliaとRで差を求める").click();
  await expect(main.getByRole("table")).toContainText("79.98");
  await choose(/今後、/);
  await button(/報告を書く/).click();
  await expect(main.getByRole("alert")).toContainText("ほかの人");
  await choose(/今回の3人/);
  await button(/報告を書く/).click();
  await step(/結果を自分の言葉/);
  const note = "3人の正解試行について比べた。";
  await main.getByLabel(/自分で書いた結果/).fill(note);
  await main.getByText(/報告例を読む/).press("Enter");
  await expect(main.getByText(/結果　不一致/)).toContainText("80.08");
  await main.getByText("Julia・Rで同じ結果を出す").click();
  for (const [name, source] of [
    ["rt-study.jl", "src/study"], ["rt-study.R", "src/study"], ["rt_data.csv", "public/data"],
  ]) {
    expect(await download(page, name + " を保存", name)).toBe(readFileSync(source + "/" + name, "utf8"));
  }
  await main.getByText("Juliaで実行する手順とコード").click();
  await main.getByText("Rで実行する手順とコード").click();
  await page.addStyleTag({ content: "html { font-size: 200% !important }" });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await main.getByText(/発展実習　個人差/).click();
  await main.getByText("Juliaで計算して画面と照合する").click();
  await main.getByText("Rで計算して画面と照合する").click();
  for (const name of ["julia-report", "r-report", "julia-correct", "r-correct"]) {
    const image = main.locator(`img[src$="/screens/${name}.png"]`);
    await image.scrollIntoViewIfNeeded();
    await expect.poll(() => image.evaluate((el) => el.naturalWidth)).toBeGreaterThan(0);
  }
  await expect(main.getByText("18.59〜141.58ミリ秒")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  const report = await download(page, "報告を保存する", "rt-report.txt");
  expect(report).toContain("12試行のうち10試行");
  expect(report).toContain("80.08ミリ秒");
  expect(report).toContain(note);
  await main.getByRole("link", { name: /Quarto/ }).click();
  await expect(main).toContainText("正解試行のみ」と同じ条件");
  await expect(main).not.toContainText(note);
  await main.getByRole("link", { name: /反応時間の研究実習へ/ }).click();
  await expect(main.getByLabel(/自分で書いた結果/)).toHaveValue(note);
  await button("一覧へ戻る").click();
  await expect(total).toBeVisible();
  await main.getByRole("link", { name: /反応時間の研究実習.*続き/ }).click();
  await expect(main.getByLabel(/自分で書いた結果/)).toHaveValue(note);
  await page.reload();
  await expect(main.getByRole("heading", { name: /文字と色/, level: 2 })).toBeVisible();
  expect(errors).toEqual([]);
});

test("ロードマップから実習を開き、計画を変えた後も当初の予想が残る", async ({ page }) => {
  await page.goto("./roadmap.html");
  await page.getByRole("link", { name: /反応時間の研究実習/ }).click();
  const main = page.getByRole("main");
  const click = (name) => main.getByRole("button", { name }).click();
  const choose = (name) => main.getByRole("radio", { name }).check();
  await choose("差はない");
  await choose(/正解試行のみ/);
  await click(/試行を数える/);
  await main.getByLabel(/参加者は何人/).fill("3");
  await main.getByLabel(/何件/).fill("10");
  await click("← 前へ");
  await choose(/全試行/);
  await click(/試行を数える/);
  await expect(main.getByLabel(/何件/)).toHaveValue("");
  await expect(main.getByText("誤答・除外")).toHaveCount(0);
  await main.getByLabel(/何件/).fill("12");
  await click(/条件ごとにまとめる/);
  await choose(/参加者と条件/);
  await main.getByLabel(/P01の差/).fill("75.5");
  await click(/3人の結果を見る/);
  await choose(/今回の3人/);
  await click(/報告を書く/);
  const report = await download(page, "報告を保存する", "rt-report.txt");
  expect(report).toContain("初回の計画　差はない。正解試行のみ");
  expect(report).toContain("平均で82.65ミリ秒");
  expect(report).toContain("12試行のうち12試行");
  await main.getByText(/発展実習　個人差/).click();
  await expect(main.getByText("61.95〜103.35ミリ秒")).toBeVisible();
  await main.getByText("Juliaで計算して画面と照合する").click();
  await main.getByText("Rで計算して画面と照合する").click();
  for (const name of ["julia-all", "r-all"]) {
    const image = main.locator(`img[src$="/screens/${name}.png"]`);
    await image.scrollIntoViewIfNeeded();
    await expect.poll(() => image.evaluate((el) => el.naturalWidth)).toBeGreaterThan(0);
  }
  await main.getByRole("link", { name: /Quarto/ }).click();
  await expect(main).toContainText("研究実習では全試行を選びました");
  await page.goBack();
  await expect(main.getByLabel(/自分で書いた結果/)).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/roadmap\.html$/);
});

test("実習のCSVを取得できなければ、同じ画面で再試行できる", async ({ page }) => {
  const url = "**/data/rt_data.csv";
  await page.route(url, (route) => route.fulfill({ status: 503, body: "" }));
  await page.goto("./#study/rt");
  await expect(page.getByRole("alert")).toContainText("反応時間データ");
  await page.unroute(url);
  await page.getByRole("button", { name: "もう一度読み込む" }).click();
  await expect(page.getByRole("heading", { name: /文字と色/, level: 2 })).toBeFocused();
});

test("Quarto実習から配布ZIPと図入りHTMLを開き、狭い画面で実行手順を読める", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto("./");
  const main = page.getByRole("main");
  await main.getByRole("link", { name: /QuartoでHTML/ }).click();
  await expect(page).toHaveURL(/#study\/report$/);
  await expect(main.getByRole("heading", { level: 1 })).toBeFocused();
  await expect(page).toHaveTitle(/QuartoでHTML/);
  const file = page.waitForEvent("download");
  await main.getByRole("link", { name: /実習ファイル一式（ZIP）/ }).click();
  const zip = await file;
  expect(zip.suggestedFilename()).toBe("rt-report.zip");
  expect(readFileSync(await zip.path()).equals(readFileSync("public/templates/rt-report.zip"))).toBe(true);

  const opened = page.waitForEvent("popup");
  await main.getByRole("link", { name: /完成したHTMLを開く/ }).click();
  const report = await opened;
  await report.setViewportSize({ width: 320, height: 720 });
  await expect(report).toHaveURL(/\/Learning_Julia\/templates\/rt-report\.html$/);
  await expect(report.getByRole("table")).toContainText("80.08");
  await expect(report.locator(".callout-body")).toContainText("10試行");
  const plot = report.getByRole("img", { name: /参加者ごとの条件差/ });
  await expect.poll(() => plot.evaluate((img) => img.naturalWidth)).toBeGreaterThan(0);
  await expect(plot).toHaveAttribute("src", /^data:image\/png/);
  await report.getByText("参加者別の表を作る", { exact: true }).click();
  await expect(report.locator("pre").filter({ hasText: "eachrow" })).toBeVisible();
  expect(await report.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await report.close();

  for (const summary of await main.locator("summary").all()) await summary.press("Enter");
  await expect(main.getByRole("region", { name: "Rコード", exact: true })).toContainText('quarto::quarto_render("report.qmd"');
  await expect(main.locator("p").filter({ hasText: "人数は3人のまま" })).toContainText("82.65");
  await page.addStyleTag({ content: "html { font-size: 200% !important }" });
  for (const name of ["julia-project", "quarto-render", "julia-csv", "r-csv"]) {
    const image = main.locator('img[src$="/screens/' + name + '.png"]');
    await image.scrollIntoViewIfNeeded();
    await expect.poll(() => image.evaluate((el) => el.naturalWidth)).toBeGreaterThan(0);
  }
  await main.getByRole("button", { name: "Quartoの実行画面を拡大する" }).click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await main.getByRole("link", { name: /研究ごとに環境/ }).click();
  await expect(main.getByRole("heading", { name: /研究ごとにパッケージ/ })).toBeVisible();
  await main.getByRole("link", { name: /実習へ.*JuliaとQuarto/ }).click();
  await expect(page).toHaveURL(/#study\/report$/);
});

test("RからJuliaを呼ぶ実習で配布物、Rの実行画面、関数名の書き分けを確認する", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto("./#study/report");
  const main = page.getByRole("main");
  await main.getByRole("link", { name: /RからJuliaを呼び/ }).click();
  await expect(page).toHaveURL(/#lesson\/r-to-julia$/);
  const pending = page.waitForEvent("download");
  await main.getByRole("link", { name: /RからJuliaを呼ぶ実習一式/ }).click();
  const zip = await pending;
  expect(zip.suggestedFilename()).toBe("r-to-julia.zip");
  expect(readFileSync(await zip.path()).equals(readFileSync("public/templates/r-to-julia.zip"))).toBe(true);
  const next = () => main.getByRole("button", { name: "次へ →" }).click();
  const screen = async (name, code) => {
    await expect(main.getByRole("region", { name: "Rコード", exact: true })).toContainText(code);
    const image = main.locator('img[src$="/screens/r-' + name + '.png"]');
    await image.scrollIntoViewIfNeeded();
    await expect.poll(() => image.evaluate((el) => el.naturalWidth)).toBeGreaterThan(0);
    await main.getByRole("button", { name: "Rのコンソールを拡大する" }).click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  };
  for (let i = 0; i < 3; i++) await next();
  await screen("connect", 'juliaCall("sum"');
  await next();
  const input = main.getByRole("textbox");
  await input.fill("julia_call");
  await input.press("Enter");
  await expect(input).toHaveAttribute("aria-invalid", "true");
  await input.fill("juliaCall");
  await input.press("Enter");
  await expect(input).toBeDisabled();
  await next();
  await next();
  await screen("gaps", 'juliaCall("rt_gaps"');
  await next();
  await next();
  await screen("run", 'source("run.R")');
  await expect(main.getByRole("region", { name: "実行結果" })).toContainText("82.65");
  await main.getByRole("link", { name: /QuartoでHTML/ }).click();
  await expect(page).toHaveURL(/#study\/report$/);
});
