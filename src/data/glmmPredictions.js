import data from "./glmmPredictions.json" with { type: "json" };

export const people = data.people.length;
export const items = data.items.length;
export const codes = [[0, 1], [-0.5, 0.5], [-1, 1]];

// 数字は画面の参加者・項目番号と同じく1から始まる。
export function predictions(person, item, coding = 0) {
  const [a, b] = codes[coding];
  const slope = data.beta[1] / (b - a);
  const intercept = data.beta[0] - a * slope;
  const pair = (offset) => [a, b].map((x) => 1 / (1 + Math.exp(-(intercept + slope * x + offset))));
  return {
    intercept, slope,
    known: pair(data.people[person - 1] + data.items[item - 1]),
    zero: pair(0),
    marginal: data.marginal,
    observed: (person + item) % 2 ? "B" : "A",
  };
}
