// 配布表は1行1試行番号。個人差の項を除いた同じモデルの予測を使う。
const columns = "trial,n_a,n_b,raw_a,raw_b,a,b,var_a,var_b,cov_ab,cov_5";

export function readGammGrid(csv) {
  const [header, ...lines] = csv.trim().split(/\r?\n/);
  const invalid = () => { throw new Error("試行番号と予測表の列を確認してください"); };
  if (header.replaceAll('"', "") !== columns || lines.length !== 60) invalid();
  const rows = lines.map((line, i) => {
    const fields = line.split(",");
    const values = fields.map(Number);
    const [trial, nA, nB, rawA, rawB, a, b, varA, varB, cov, cov5] = values;
    if (fields.length !== 11 || fields.some(f => !f.trim()) || !values.every(Number.isFinite) ||
        trial !== i + 1 || nA + nB !== 40 || nA <= 0 || nB <= 0 ||
        varA < 0 || varB < 0 || cov ** 2 > varA * varB) invalid();
    return { trial, nA, nB, rawA, rawB, a, b, gap: b - a, variance: varA + varB - 2 * cov, cov5 };
  });
  const ref = rows[4];
  return rows.map(row => {
    const changeVariance = row.variance + ref.variance - 2 * row.cov5;
    // 同じ第5試行どうしを引くと、CSVへの丸め誤差を除き分散は0。
    if (changeVariance < -1e-8 || (row === ref && Math.abs(changeVariance) > 1e-8)) invalid();
    return {
      ...row, gapMargin: 1.96 * Math.sqrt(row.variance),
      change: row.gap - ref.gap, changeMargin: row === ref ? 0 : 1.96 * Math.sqrt(changeVariance),
    };
  });
}
