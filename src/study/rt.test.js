import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { formatHashRoute, parseHashRoute } from "../route.js";
import { analysisOutput, checkStep, matches, readTrials, reportLines, summarize } from "./rt.js";

const csv = readFileSync(new URL("../../public/data/rt_data.csv", import.meta.url), "utf8");
const trials = readTrials(csv);
const results = { correct: summarize(trials, "correct"), all: summarize(trials, "all") };

describe("反応時間の研究実習", () => {
  it("実習には固定の入口があり、URLに記録や回答を含めない", () => {
    const view = parseHashRoute("#study/rt", []);
    expect(view).toEqual({ name: "study" });
    expect(formatHashRoute({ ...view, draft: "練習" })).toBe("#study/rt");
    expect(parseHashRoute("#study/report", [])).toEqual({ name: "report" });
    expect(formatHashRoute({ name: "report", rule: "all" })).toBe("#study/report");
    expect(parseHashRoute("#study/other", [])).toEqual({ name: "home" });
  });

  it("両条件5件ずつでも、参加者ごとの重みが違う", () => {
    const { correct, all } = results;
    expect(correct.n).toBe(10);
    expect(correct.people.map((p) => [p.id, p.nCong, p.nIncong])).toEqual([
      ["P01", 2, 1], ["P02", 2, 2], ["P03", 1, 2],
    ]);
    expect(correct.paired).toBeCloseTo((55.05 + 80.65 + 104.55) / 3, 10);
    expect(correct.pooled).toBeCloseTo(588.44 - 508.46, 10);
    expect(all.paired).toBeCloseTo(all.pooled, 10);
    const reversed = summarize([...trials].reverse(), "correct");
    expect(reversed.people).toEqual(correct.people);
    expect(reversed.paired).toBeCloseTo(correct.paired, 10);
    // 加算順による浮動小数点の端数は、表示する小数第2位より十分細かく比べる。
    expect(reversed.pooled).toBeCloseTo(correct.pooled, 10);
    expect(analysisOutput(results)).toBe(`correct  n=10
P01  55.05
P02  80.65
P03  104.55
paired=80.08  pooled=79.98
all  n=12
P01  75.50
P02  80.65
P03  91.80
paired=82.65  pooled=82.65`);
  });

  it("配布データの列・値の破損と、正解試行で条件がそろわない参加者を見落とさない", () => {
    expect(readTrials(csv.replaceAll("\n", "\r\n"))).toEqual(trials);
    for (const bad of [csv.replace("id,", "x,"), csv.replace("true", "NA"), csv.replace("498.2", "")]) {
      expect(() => readTrials(bad)).toThrow();
    }
    for (const drop of [(row) => row.id === "P01", (row) => row.id === "P01" && row.cond === "cong"]) {
      const changed = trials.map((row) => drop(row) ? { ...row, correct: false } : row);
      expect(() => summarize(changed, "correct")).toThrow("両条件");
    }
  });

  it("初めて開いた未入力の欄でも、次に埋める欄が分かる", () => {
    expect(checkStep(1, {}, results.all)).toContain("人数");
    expect(checkStep(1, { participants: "3" }, results.all)).toContain("件数");
    expect(checkStep(2, { grouping: "both" }, results.all)).toContain("差を入力");
    expect(matches(undefined, 0)).toBe(false);
  });

  it("全角数字に対応し、空欄・別単位・別の計画の値を正解にしない", () => {
    expect(matches(" ５５．０５０ ", 55.05)).toBe(true);
    for (const value of ["55.05秒", "55,05", "55.051", "5.505e1", "５５．０６", "-55.05"]) {
      expect(matches(value, 55.05)).toBe(false);
    }
    expect(matches("", 0)).toBe(false);
    const answers = { grouping: "both", gap: "75.5" };
    expect(checkStep(2, answers, results.all)).toBe("");
    expect(checkStep(2, answers, results.correct)).toContain("560.40");
    expect(checkStep(2, { ...answers, gap: "−75.5" }, results.all)).toContain("逆");
  });

  it("予想の向きで採点せず、計画を変更した再分析では最初の計画も残す", () => {
    const initial = { rule: "all", prediction: "faster" };
    expect(checkStep(0, initial)).toBe("");
    expect(checkStep(0, { rule: "all" })).not.toBe("");
    const plan = { rule: "correct", prediction: "same", initial };
    const text = reportLines(results, plan).join("\n");
    expect(text).toContain("初回の計画　一致のほうが長い。全試行");
    expect(text).toContain("12試行のうち10試行");
    expect(text).toContain("平均で80.08ミリ秒");
    expect(text).toContain("平均差は82.65ミリ秒");
    expect(reportLines(results, { ...initial, initial }).join("")).not.toContain("再分析");
  });
});
