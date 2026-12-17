import { useEffect, useState } from "react";
import { C } from "./theme.js";
import { readEyeTime } from "./data/eyeTime.js";

export default function EyeTime({ timeline, children }) {
  const [data, setData] = useState(null);
  const [selected, setSelected] = useState(null);
  useEffect(() => {
    const controller = new AbortController();
    fetch(import.meta.env.BASE_URL + "data/" + timeline + ".csv", { signal: controller.signal })
      .then(response => {
        if (!response.ok) throw new Error("予測表を読み込めません");
        return response.text();
      })
      .then(csv => setData(readEyeTime(timeline, csv)))
      .catch(() => { if (!controller.signal.aborted) setData(false); });
    return () => controller.abort();
  }, [timeline]);

  if (!data) return <>{children}<p className="mt-2 text-sm" role="status">{data === false
    ? "時刻を選ぶための予測表を読み込めませんでした。冒頭のCSVとJuliaの例で確認できます。"
    : "時刻ごとの予測を読み込んでいます…"}</p></>;

  const { rows, step, initial } = data;
  const ms = selected ?? initial;
  const row = rows[ms / step];
  // 横軸の位置は generate-lesson-figures.jl の gen_eye_figures と共通。
  const x = 62 + 345 * ms / 2000;
  return (
    <div className="mx-auto max-w-lg text-sm leading-6" style={{ color: C.ink }}>
      <div className="relative">
        {children}
        <svg viewBox="0 0 440 294" aria-hidden="true" className="pointer-events-none absolute inset-0 w-full">
          <path d={`M${x} 60V228`} stroke={C.purpleDeep} strokeWidth="2" />
          <circle cx={x} cy="228" r="4" fill={C.purpleDeep} />
        </svg>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-3">
        <label className="min-w-0 grow basis-32 font-bold">語の開始から {ms.toLocaleString("ja-JP")} ms
          <input aria-label="語の開始からの時間（ms）" type="range" min="0" max="2000"
            step={step} value={ms} onChange={e => setSelected(Number(e.target.value))}
            className="block h-10 w-full" style={{ accentColor: C.purpleDeep }} />
        </label>
        <button type="button" className="min-h-11 font-bold underline" style={{ color: C.purpleDeep }}
          onClick={() => setSelected(initial)}>{initial.toLocaleString("ja-JP")} msに戻す</button>
      </div>
      <div aria-live="polite" aria-atomic="true" className="rounded-xl bg-white p-3 tabular-nums">
        <p className="font-bold">{row.difference}</p>
        <p>{row.detail}</p>
      </div>
    </div>
  );
}
