// 4組が独立で、条件と経験の積を含む二項モデルの予測は各組の割合に一致する。
export const groups = [
  { name: "経験少", a: 10, b: 25 },
  { name: "経験多", a: 50, b: 75 },
];
const size = 100;
const rates = groups.flatMap(({ a, b }) => [a / size, b / size]);

function checkShare(share) {
  if (!Number.isFinite(share) || share < 0 || share > 1) throw new RangeError("構成比は0から1までです");
}

// このモデルでは条件を固定するとロジットは経験コードの一次式になる。
// そのため、コードの平均での予測は、2群のロジットを同じ比率で平均して確率に戻せば求められる。
export function compareAverages(share, reverse = false) {
  checkShare(share);
  const mix = (few, many) => share * few + (1 - share) * many;
  const logit = (p) => Math.log(p / (1 - p));
  const atMean = (few, many) => 1 / (1 + Math.exp(-mix(logit(few), logit(many))));
  const pair = (average) => {
    const a = 100 * average(rates[0], rates[2]);
    const b = 100 * average(rates[1], rates[3]);
    return { a, b, gap: reverse ? a - b : b - a };
  };
  return { standardized: pair(mix), atMean: pair(atMean) };
}

export function interactionRows(share, reverse = false) {
  checkShare(share);
  const terms = [
    ["few", "経験少", 1, 0],
    ["many", "経験多", 0, 1],
    ["many_minus_few", "差の差", -1, 1],
    ["weighted", "重み付き平均", share, 1 - share],
  ];
  return terms.map(([id, label, low, high]) => {
    const w = [-low, low, -high, high];
    const estimate = (reverse ? -100 : 100) * rates.reduce((sum, p, i) => sum + w[i] * p, 0);
    const variance = rates.reduce((sum, p, i) => sum + w[i] ** 2 * p * (1 - p) / size, 0);
    const margin = 100 * 1.96 * Math.sqrt(variance);
    return { id, label, estimate, lower: estimate - margin, upper: estimate + margin };
  });
}

export function interactionCsv(rows, share, reverse) {
  return [
    "comparison,estimate_pp,lower_pp,upper_pp,share_few,direction",
    ...rows.map(({ id, estimate, lower, upper }) =>
      [id, estimate, lower, upper, id === "weighted" ? share : "", reverse ? "A-B" : "B-A"].join(",")
    ),
  ].join("\n") + "\n";
}
