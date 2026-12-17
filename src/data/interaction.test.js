import { readFileSync } from "node:fs";
import { describe, it, expect } from "vitest";
import { LESSONS } from "./lessons/eager.js";
import { groups, compareAverages, interactionRows, interactionCsv } from "./interaction.js";

const lesson = LESSONS.find((l) => l.id === "interaction-report");
const rounded = (row) => [row.estimate, row.lower, row.upper].map((n) => Number(n.toFixed(1)));

describe("予測確率から結果を報告する", () => {
  it("オッズ比が等しい4組から、Julia掲載値と同じ確率差・差の差・区間を得る", () => {
    for (const { a, b } of groups) expect(b * (100 - a) / (a * (100 - b))).toBe(3);
    const example = interactionRows(0.8).map(rounded);
    expect(example).toEqual([[15, 4.7, 25.3], [25, 12, 38], [10, -6.6, 26.6], [17, 8.3, 25.7]]);
    expect(example.slice(0, 3)).toEqual(lesson.pages[3].out.split("\n").map((s) => JSON.parse(s)));
    const { standardized, atMean } = compareAverages(0.8);
    const pair = ({ a, b, gap }) => [a, b, gap].map((n) => Number(n.toFixed(1)));
    expect([example[3], rounded(interactionRows(0.5)[3]), pair(standardized), pair(atMean)])
      .toEqual(lesson.pages[4].out.split("\n").map((s) => JSON.parse(s)));
  });

  it("経験コードの平均での予測と、条件ごとに確率を平均した予測を区別する", () => {
    for (let i = 0; i <= 20; i++) {
      const share = i / 20;
      const { standardized, atMean } = compareAverages(share);
      expect(standardized.gap).toBeCloseTo(interactionRows(share)[3].estimate);
      // 4組のオッズは 1/9, 1/3, 1, 3。平均コードでのオッズ比も3になる。
      const oddsA = (1 / 9) ** share;
      expect(atMean.a).toBeCloseTo(100 * oddsA / (1 + oddsA));
      expect(atMean.b).toBeCloseTo(100 * 3 * oddsA / (1 + 3 * oddsA));
      const reversed = compareAverages(share, true);
      expect(reversed.atMean.gap).toBeCloseTo(-atMean.gap);
      expect(reversed.standardized.gap).toBeCloseTo(-standardized.gap);
      if (share === 0 || share === 1) expect(atMean.gap).toBeCloseTo(standardized.gap);
    }
    expect(() => compareAverages(NaN)).toThrow();
  });

  it("比較方向を逆にすると区間の上下が入れ替わり、構成比は平均だけに影響する", () => {
    for (let i = 0; i <= 20; i++) {
      const share = i / 20;
      const rows = interactionRows(share);
      const reversed = interactionRows(share, true);
      expect(rows.slice(0, 3)).toEqual(interactionRows(0).slice(0, 3));
      expect(rows[3].estimate).toBeCloseTo(25 - 10 * share);
      for (const [j, r] of rows.entries()) {
        expect(reversed[j].lower).toBeCloseTo(-r.upper);
        expect(reversed[j].upper).toBeCloseTo(-r.lower);
        expect(reversed[j].estimate).toBeCloseTo(-r.estimate);
      }
      const csv = interactionCsv(reversed, share, true).trim().split("\n");
      expect(csv).toHaveLength(5);
      expect(csv.at(-1).split(",").slice(-2)).toEqual([String(share), "A-B"]);
    }
    expect(rounded(interactionRows(0)[3])).toEqual(rounded(interactionRows(0)[1]));
    expect(rounded(interactionRows(1)[3])).toEqual(rounded(interactionRows(1)[0]));
    for (const invalid of [-0.1, 1.2, NaN]) expect(() => interactionRows(invalid)).toThrow();
  });

  it("配布する2言語のコードは説明ページと同じ順で、関連補講と各文献に読める案内が付く", () => {
    for (const script of lesson.pages[0].scripts) {
      const field = script.label === "Julia" ? "code" : "rCode";
      const blocks = lesson.pages.flatMap((p) => p[field] ? [p[field]] : []);
      expect(blocks.length).toBeGreaterThanOrEqual(4);
      let index = -1;
      for (const block of blocks) {
        expect(script.code.indexOf(block)).toBeGreaterThan(index);
        index = script.code.indexOf(block);
      }
    }
    const pages = LESSONS.flatMap((l) => l.pages);
    for (const page of pages.filter((p) => p.relatedLesson)) {
      expect(LESSONS.some((l) => l.id === page.relatedLesson)).toBe(true);
    }
    const items = pages.flatMap((p) => p.readings ?? []);
    expect(items.length).toBeGreaterThanOrEqual(8);
    const bibliography = readFileSync("public/" + lesson.pages[5].download.path, "utf8");
    expect(bibliography.match(/^@/gm)).toHaveLength(items.length);
    for (const item of items) {
      expect(bibliography).toContain("{" + (item.doi || item.url) + "}");
      expect(new URL(item.url).protocol).toBe("https:");
      expect(item.guide.length).toBeGreaterThan(25);
      expect(item.author).toBeTruthy();
      expect(item.title).toBeTruthy();
      if (item.doi) expect(item.doi).toMatch(/^10\.\d+\/.+/);
    }
  });
});
