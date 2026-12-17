// 補講27・29のCSVは、時刻順に並んだ数値4列。補間せず掲載された時刻だけを選ぶ。
const percent = eta => 100 / (1 + Math.exp(-eta));
const fmt = (x, digits) => Number(x.toFixed(digits)).toFixed(digits).replace("-", "−");

export function readEyeTime(id, csv) {
  const gaze = id === "visual-world";
  const columns = gaze ? "ms,eta_a,eta_b,gap_pp" : "ms,a,b,se";
  const step = gaze ? 100 : 50;
  const [header, ...lines] = csv.trim().split(/\r?\n/);
  const invalid = () => { throw new Error("予測表の列と時刻を確認してください"); };
  if ((!gaze && id !== "pupil-gamm") || header.replaceAll('"', "") !== columns ||
      lines.length !== 2000 / step + 1) invalid();
  const rows = lines.map((line, i) => {
    const fields = line.split(",");
    const values = fields.map(Number);
    const [ms, a, b, last] = values;
    if (fields.length !== 4 || fields.some(v => !v.trim()) || !values.every(Number.isFinite) || ms !== step * i) invalid();
    if (gaze) {
      const gap = percent(b) - percent(a);
      if (Math.abs(gap - last) > 1e-8) invalid();
      return { ms, gap, detail: `A ${fmt(percent(a), 1)}%　B ${fmt(percent(b), 1)}%`,
        difference: `B − A は ${fmt(gap, 1)} ポイント` };
    }
    if (last < 0) invalid();
    const gap = b - a;
    const margin = 1.96 * last;
    return { ms, gap, detail: `時点別の近似95%区間　${fmt(gap - margin, 3)}〜${fmt(gap + margin, 3)} mm`,
      difference: `B − A は ${fmt(gap, 3)} mm` };
  });
  return { rows, step, initial: gaze ? 800 : 1100 };
}
