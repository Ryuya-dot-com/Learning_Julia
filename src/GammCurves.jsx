import { useEffect, useState } from "react";
import { C } from "./theme.js";
import { readGammGrid } from "./data/gamm.js";

const modes = {
  means: { label: "平均反応時間", ticks: [460, 500, 540, 580, 620, 660] },
  gap: { label: "条件差", ticks: [-80, -60, -40, -20, 0, 20] },
  change: { label: "第5試行からの変化", ticks: [-40, -20, 0, 20, 40, 60] },
};
const inkA = "#116962", inkB = "#A3401D";
const fmt = x => x.toFixed(1).replace("-", "−");
const x = trial => 45 + (trial - 1) * 292 / 59;

function Curves({ rows, initial }) {
  const [mode, setMode] = useState(initial);
  const [trial, setTrial] = useState(initial === "change" ? 50 : 5);
  const [raw, setRaw] = useState(true);
  const row = rows[trial - 1];
  const { ticks, label } = modes[mode];
  const means = mode === "means";
  const y = value => 185 - (value - ticks[0]) * 168 / (ticks.at(-1) - ticks[0]);
  const points = fn => rows.map(r => x(r.trial) + "," + y(fn(r)));
  const margin = r => mode === "gap" ? r.gapMargin : r.changeMargin;
  const bounds = r => fmt(r[mode] - margin(r)) + "〜" + fmt(r[mode] + margin(r));
  const title = means ? label : mode === "gap" ? "条件差（B − A）" : "条件差の変化（選択した試行 − 第5試行）";
  return (
    <figure aria-label="試行ごとの予測を比べる" className="my-5 rounded-2xl p-3 text-sm leading-6 sm:p-5"
      style={{ background: C.paper, border: "1px solid " + C.line, color: C.ink }}>
      <div role="group" aria-label="縦軸の切り替え" className="flex flex-wrap gap-2">
        {Object.entries(modes).map(([id, view]) => (
          <button key={id} type="button" className="min-h-11 rounded-xl px-3 font-bold"
            style={{ background: mode === id ? C.purpleDeep : "white", color: mode === id ? "white" : C.purpleDeep,
              border: "1px solid " + C.purpleDeep }}
            aria-pressed={mode === id} onClick={() => setMode(id)}>{view.label}</button>
        ))}
      </div>
      <p className="mt-4 font-bold">{title}（ms）</p>
      <svg viewBox="0 0 355 230" role="img" aria-label={title + "、横軸は第1〜60試行"}
        className="mx-auto mt-2 block w-full max-w-lg rounded-xl bg-white" fontSize="13" fill={C.body}>
        {ticks.map(t => <g key={t}>
          <line x1="45" x2="337" y1={y(t)} y2={y(t)} stroke={C.line} />
          <text x="37" y={y(t) + 4} textAnchor="end">{String(t).replace("-", "−")}</text>
        </g>)}
        {[1, 10, 20, 30, 40, 50, 60].map(t =>
          <text key={t} x={x(t)} y="203" textAnchor="middle">{t}</text>)}
        <text x="191" y="222" textAnchor="middle">試行番号</text>
        {!means && <>
          <polygon fill="#DBCCEA" points={[
            ...points(r => r[mode] + margin(r)), ...points(r => r[mode] - margin(r)).reverse(),
          ].join(" ")} />
          <line x1="45" x2="337" y1={y(0)} y2={y(0)} stroke={C.body} strokeDasharray="4 3" />
        </>}
        <line x1={x(trial)} x2={x(trial)} y1="17" y2="185" stroke={C.sub} strokeDasharray="2 2" />
        {means && raw && rows.map(r => <g key={r.trial} opacity=".48">
          <circle cx={x(r.trial)} cy={y(r.rawA)} r="2.3" fill={inkA} />
          <rect x={x(r.trial) - 2} y={y(r.rawB) - 2} width="4" height="4" fill={inkB} />
        </g>)}
        {(means ? ["a", "b"] : [mode]).map(key => {
          const color = key === "a" ? inkA : key === "b" ? inkB : C.purpleDeep;
          return <g key={key}>
            <polyline fill="none" stroke={color} strokeWidth="2.5" strokeDasharray={key === "b" ? "6 3" : undefined}
              points={points(r => r[key]).join(" ")} />
            {key === "b" ?
              <rect x={x(trial) - 4} y={y(row[key]) - 4} width="8" height="8" fill={color} stroke="white" strokeWidth="1.5" /> :
              <circle cx={x(trial)} cy={y(row[key])} r="4.5" fill={color} stroke="white" strokeWidth="1.5" />}
          </g>;
        })}
      </svg>
      {means && <label className="flex min-h-11 flex-wrap items-center gap-x-4">
        <span style={{ color: inkA }}>A 実線・丸</span><span style={{ color: inkB }}>B 破線・四角</span>
        <span><input type="checkbox" checked={raw} onChange={e => setRaw(e.target.checked)} /> 観測平均の点を表示</span>
      </label>}
      <div className="mt-2 flex flex-wrap items-center gap-x-3">
        <label className="min-w-0 grow basis-32 font-bold">第{trial}試行
          <input className="block h-9 w-full" aria-label="試行番号" type="range" min="1" max="60"
            value={trial} style={{ accentColor: C.purpleDeep }} onChange={e => setTrial(Number(e.target.value))} />
        </label>
        {[5, 50].map(t => <button key={t} type="button" onClick={() => setTrial(t)}
          className="min-h-11 font-bold underline" style={{ color: C.purpleDeep }}>第{t}試行へ</button>)}
      </div>
      <div aria-live="polite" aria-atomic="true" className="mt-2 rounded-xl bg-white p-3 tabular-nums">
        <p className="font-bold">第{trial}試行の予測</p>
        {means ? <>
          <p>A {fmt(row.a)} ms　B {fmt(row.b)} ms</p>
          {raw && <p style={{ color: C.sub }}>観測平均　A {fmt(row.rawA)} ms（{row.nA}人）、B {fmt(row.rawB)} ms（{row.nB}人）</p>}
        </> : mode === "change" && <p>第5試行のB − A は {fmt(rows[4].gap)} ms</p>}
        <p>B − A は {fmt(row.gap)} ms</p>
        {mode === "change" && <p className="font-bold">差の変化は {fmt(row.change)} ms</p>}
        {!means && <p>{mode === "change" && trial === 5 ? "同じ推定値を引くので変化は常に0です。" :
          "近似95%区間　" + bounds(row) + " ms"}</p>}
      </div>
      <figcaption className="mt-2" style={{ color: C.body }}>
        {means ? "線は参加者のずれを0にした予測です。第5試行から第50試行へ、AとBの開きが小さくなります。" :
          "帯は試行ごとの近似95%区間です。横の破線は" +
          (mode === "gap" ? "両条件の予測が同じ位置です。" : "条件差が第5試行と同じ位置です。")}
      </figcaption>
    </figure>
  );
}

export default function GammCurves({ initial }) {
  const [rows, setRows] = useState(null);
  useEffect(() => {
    const controller = new AbortController();
    fetch(import.meta.env.BASE_URL + "data/gamm-grid.csv", { signal: controller.signal })
      .then(response => {
        if (!response.ok) throw new Error("予測表の読み込みに失敗しました");
        return response.text();
      })
      .then(readGammGrid).then(setRows)
      .catch(() => { if (!controller.signal.aborted) setRows([]); });
    return () => controller.abort();
  }, []);
  if (!rows) return <p role="status">試行ごとの予測を読み込んでいます…</p>;
  if (!rows.length) return <p role="alert">図の予測表を読み込めませんでした。再読み込みするか、冒頭のCSVとJuliaの例で確認してください。</p>;
  return <Curves rows={rows} initial={initial} />;
}
