// 配布CSV専用。1行が1試行で、時刻の単位はミリ秒。
export const rules = { correct: "正解試行のみ", all: "全試行" };
export const predictions = {
  slower: "不一致のほうが長い",
  same: "差はない",
  faster: "一致のほうが長い",
};

export const ms = (value) => value.toFixed(2);
const mean = (values) => values.reduce((sum, n) => sum + n, 0) / values.length;

export function readTrials(csv) {
  const [header, ...lines] = csv.trim().split(/\r?\n/);
  if (header !== "id,cond,rt,correct" || !lines.length) throw new Error("反応時間の表を確認してください");
  return lines.map((line) => {
    const [id, cond, time, answer, ...extra] = line.split(",");
    if (!id || !["cong", "incong"].includes(cond) || !Number.isFinite(Number(time)) ||
        Number(time) <= 0 || !["true", "false"].includes(answer) || extra.length) {
      throw new Error("試行の値を確認してください");
    }
    return { id, cond, rt: Number(time), correct: answer === "true" };
  });
}

export function summarize(trials, rule) {
  const rows = rule === "correct" ? trials.filter((row) => row.correct) : trials;
  function contrast(subset) {
    const times = (cond) => subset.filter((row) => row.cond === cond).map((row) => row.rt);
    const left = times("cong");
    const right = times("incong");
    if (!left.length || !right.length) throw new Error("両条件がそろわない参加者がいます");
    const cong = mean(left);
    const incong = mean(right);
    return { cong, incong, nCong: left.length, nIncong: right.length, gap: incong - cong };
  }
  // 除外前の名簿から始め、正解がない人も黙って落とさない。
  const ids = [...new Set(trials.map((row) => row.id))].sort();
  const people = ids.map((id) => ({ id, ...contrast(rows.filter((row) => row.id === id)) }));
  return {
    n: rows.length,
    people,
    paired: mean(people.map((person) => person.gap)),
    pooled: contrast(rows).gap,
  };
}

// 入力は、小数点以下2桁までで示した値と比較する。空欄を0と見なさない。
export function matches(text, target) {
  if (typeof text !== "string") return false;
  const normalized = text.trim().normalize("NFKC").replace(/^−/, "-");
  return /^[+-]?\d+(?:\.\d+)?$/.test(normalized) && Number(normalized) === Number(ms(target));
}

export function checkStep(step, answers, result) {
  const { prediction, rule, participants, count, grouping, gap, conclusion } = answers;
  if (step === 0 && (!prediction || !rule)) return "予想と、分析に含める試行を1つずつ選びましょう。予想の向きは自由です。";
  if (step === 1) {
    if (!participants?.trim()) return "まず、参加者の人数を入力しましょう。同じIDは1人と数えます。";
    if (!matches(participants, result.people.length)) return "1人が何回も答えています。IDの種類を数えてみましょう。";
    if (!count?.trim()) return "計画に含める試行の件数も入力しましょう。";
    if (!matches(count, result.n)) return rule === "correct"
      ? "正解試行のみを選びました。「除外」の行を引き、両条件を合わせて数えましょう。"
      : "全試行を選びました。誤答の行も含めて数えましょう。";
  }
  if (step === 2) {
    if (grouping !== "both") return grouping === "cond"
      ? "条件だけでまとめると、3人の値が混ざります。参加者ごとに2つの平均が必要です。"
      : "同じ人の一致と不一致を別々に平均します。参加者と条件の両方を指定しましょう。";
    const first = result.people[0];
    if (!gap?.trim()) return "条件ごとの平均を使って、" + first.id + "の差を入力しましょう。";
    if (matches(gap, -first.gap)) return "差の向きが逆です。不一致の平均から一致の平均を引きましょう。";
    if (!matches(gap, first.gap)) return `${first.id}の行を見て、${ms(first.incong)} から ${ms(first.cong)} を引きます。単位を付けずに入力してください。`;
  }
  if (step === 3 && conclusion !== "sample") return conclusion === "population"
    ? "この表は3人の練習例です。ほかの人にも同じ差が出るかは分かりません。"
    : "同じ人の繰り返しを区別しましょう。3人の差を平均した結果を選んでください。";
  return "";
}

export function reportLines(results, plan) {
  const { rule, prediction } = plan;
  const main = results[rule];
  const other = rule === "correct" ? "all" : "correct";
  const change = plan.initial && (plan.initial.rule !== rule || plan.initial.prediction !== prediction);
  const direction = main.paired > 0 ? "不一致" : "一致";
  const comparison = main.paired > 0 ? "一致" : "不一致";
  return [
    "反応時間の研究実習　練習用データ rt_data.csv",
    "問い　文字の意味とインクの色が食い違うと、色を答えるまでの時間はどう変わるか。",
    ...(change ? [`初回の計画　${predictions[plan.initial.prediction]}。${rules[plan.initial.rule]}で集計。以下は計画を変更した再分析。`] : []),
    `予想　${predictions[prediction]}。`,
    `方法　同じ${main.people.length}人が両条件に回答した。${results.all.n}試行のうち${main.n}試行（${rules[rule]}）を使い、参加者ごとに平均反応時間の差（不一致 − 一致）を求めた。`,
    `個人差　${main.people.map((person) => person.id + " " + ms(person.gap)).join("、")} ミリ秒。`,
    `結果　${direction}のほうが${comparison}より、参加者の平均で${ms(Math.abs(main.paired))}ミリ秒長かった。`,
    `別の集計　${rules[other]}で同じ計算をすると、平均差は${ms(results[other].paired)}ミリ秒だった。`,
    "限界　少人数の練習データを要約した。これだけでは、ほかの人でも同じ結果になるかは判断できない。",
  ];
}

export function analysisOutput(results) {
  return Object.keys(rules).flatMap((key) => {
    const { n, people, paired, pooled } = results[key];
    return [
      `${key}  n=${n}`,
      ...people.map(({ id, gap }) => `${id}  ${ms(gap)}`),
      `paired=${ms(paired)}  pooled=${ms(pooled)}`,
    ];
  }).join("\n");
}
