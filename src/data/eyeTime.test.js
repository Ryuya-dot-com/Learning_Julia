import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { readEyeTime } from "./eyeTime.js";
import gaze from "./lessons/extra/x27-visual-world.js";
import pupil from "./lessons/extra/x29-pupil-gamm.js";

const csv = lesson => readFileSync("public/" + lesson.pages[0].download.path, "utf8");

it("視線のロジットを条件ごとに確率に戻してから差を取る", () => {
  const { rows, step, initial } = readEyeTime(gaze.pages[1].fig.timeline, csv(gaze));
  expect(rows).toHaveLength(21);
  const r = rows[initial / step];
  expect(r.ms).toBe(800);
  expect(r.detail).toBe("A 45.2%　B 69.0%");
  expect([rows[0], r, rows[18]].map(x => Number(x.gap.toFixed(1)))).toEqual(JSON.parse(gaze.pages[2].out));
});

it("瞳孔径の時点別の差と区間がJuliaと一致する", () => {
  const { rows, step, initial } = readEyeTime(pupil.pages[2].fig.timeline, csv(pupil));
  expect(rows).toHaveLength(41);
  const r = rows[initial / step];
  expect(r.ms).toBe(1100);
  const [gap, lo, hi] = JSON.parse(pupil.pages[2].out);
  expect(r.gap).toBeCloseTo(gap, 3);
  expect(r.detail).toContain(lo + "〜" + hi + " mm");
  expect(rows.at(-1).detail).toContain("−0.010〜0.014 mm");
});

it("時刻の抜け、列の取り違え、確率差の食い違い、負の標準誤差を表示しない", () => {
  const g = csv(gaze), p = csv(pupil);
  expect(() => readEyeTime(gaze.id, p)).toThrow();
  expect(() => readEyeTime(gaze.id, g.replace("\n100,", "\n0,"))).toThrow();
  expect(() => readEyeTime(gaze.id, g.replace(/,[^,]+\n100,/, ",0\n100,"))).toThrow();
  expect(() => readEyeTime(pupil.id, p.replace(/,[^,]+$/, ",-0.5"))).toThrow();
});
