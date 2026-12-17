import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { readGammGrid } from "./gamm.js";
import lesson from "./lessons/extra/x24-gamm-curves.js";

const csv = readFileSync("public/" + lesson.pages[0].download.path, "utf8");
const rows = readGammGrid(csv);
const shown = (r, key) => [r[key], r[key] - r[key + "Margin"], r[key] + r[key + "Margin"]]
  .map(n => Number(n.toFixed(1)));

it("同じ第5試行を引くと区間も0になり、2時点の比較がJuliaと一致する", () => {
  expect(rows).toHaveLength(60);
  expect(rows.reduce((n, row) => n + row.nA, 0)).toBe(1200);
  expect(shown(rows[4], "change")).toEqual([0, 0, 0]);
  expect([4, 49].map(i => shown(rows[i], "gap"))).toEqual(lesson.pages[4].out.split("\n").slice(0, 2).map(s => JSON.parse(s)));
  expect(shown(rows[49], "change")).toEqual(JSON.parse(lesson.pages[5].out));
  for (const r of rows) {
    expect(r.change).toBeCloseTo((r.b - rows[4].b) - (r.a - rows[4].a), 10);
    for (const [key, low, high] of [["gap", -80, 20], ["change", -40, 60]]) {
      expect(r[key] - r[key + "Margin"]).toBeGreaterThan(low);
      expect(r[key] + r[key + "Margin"]).toBeLessThan(high);
    }
    for (const n of [r.a, r.b, r.rawA, r.rawB]) expect(n > 460 && n < 660).toBe(true);
  }
});

it("試行順の崩れや共分散列の取り違えを見逃さない", () => {
  expect(() => readGammGrid(csv.replace("\n2,", "\n1,"))).toThrow();
  expect(() => readGammGrid(csv.replace("cov_5", "var_5"))).toThrow();
  expect(() => readGammGrid(csv.split("\n").slice(0, 60).join("\n"))).toThrow();
});
