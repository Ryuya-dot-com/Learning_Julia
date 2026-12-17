import { useState } from "react";
import { C } from "./theme.js";

export default function LoopTrace({ rt, other, limit }) {
  const [order, setOrder] = useState("rt");
  const [step, setStep] = useState(0);
  const values = order === "rt" ? rt : other;
  let current = 0;
  let best = 0;
  for (const t of values.slice(0, step)) {
    current = t > limit ? current + 1 : 0;
    best = Math.max(best, current);
  }
  const last = values[step - 1];
  const done = step === values.length;

  return (
    <figure aria-label="連続回数を1試行ずつ追う" className="my-4 rounded-xl border p-3 text-sm max-[360px]:-mx-2"
      style={{ borderColor: C.line, background: "#FAF8F4", color: C.body }}>
      <div className="flex flex-wrap gap-2" role="group" aria-label="試行の順序">
        {[["rt", "記録 A"], ["other", "記録 B"]].map(([id, name]) => (
          <button key={id} type="button" aria-pressed={order === id}
            onClick={() => setOrder(id)} className="min-h-11 flex-1 basis-28 rounded-xl border px-2 py-1 font-bold"
            style={{ borderColor: C.purpleDeep, background: order === id ? C.purpleDeep : "white", color: order === id ? "white" : C.purpleDeep }}>
            {name} <code>{id}</code>
          </button>
        ))}
      </div>
      <ol className="my-3 grid gap-1.5" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 4.4rem), 1fr))" }}>
        {values.map((t, i) => {
          const active = i === step - 1;
          const over = t > limit;
          return (
            <li key={i} aria-current={active ? "step" : undefined} className="rounded-lg border-2 py-2 text-center tabular-nums"
              style={{ borderColor: active ? C.purpleDeep : "transparent", background: i < step && over ? C.greenSoft : "white" }}>
              <div className="text-xs" style={{ color: C.sub }}>{i + 1}回目</div>
              <strong className="my-1 block text-base">{t.toFixed(1)}</strong>
              <div className="text-xs" style={{ color: i < step && over ? C.greenText : C.sub }}>
                {i >= step ? "未判定" : limit + (over ? "超" : "以下")}
              </div>
            </li>
          );
        })}
      </ol>
      <div role="status" aria-atomic="true">
        <div className="flex flex-wrap gap-2 text-center">
          {[["今の連続回数", current], ["最長連続回数", best]].map(([label, value]) => (
            <div key={label} className="flex-1 basis-32 rounded-xl py-2" style={{ background: C.purpleSoft, color: C.purpleDeep }}>
              <span className="block text-xs font-bold">{label}</span>
              <strong className="text-xl tabular-nums">{value} 回</strong>
            </div>
          ))}
        </div>
        <p className="my-3 min-h-12 leading-6">
          {step === 0 ? "単位はミリ秒です。1回目から順に判定しましょう。" :
            step + "回目の " + last.toFixed(1) + " ミリ秒は " + limit + " ミリ秒" +
            (last > limit ? "を超えたので、連続回数を1増やします。" : "以下なので、連続回数を0に戻します。")}
        </p>
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        <button type="button" disabled={!step} onClick={() => setStep(0)}
          className="min-h-11 rounded-xl border bg-white px-3 py-2 font-bold disabled:opacity-50"
          style={{ color: C.purpleDeep, borderColor: C.purpleDeep }}>最初に戻す</button>
        <button type="button" disabled={done} onClick={() => setStep(step + 1)}
          className="min-h-11 rounded-xl px-4 py-2 font-bold text-white disabled:opacity-60"
          style={{ background: C.purpleDeep }}>{done ? "判定終了" : "1試行進める"}</button>
      </div>
      <figcaption className="mt-2 text-xs leading-5" style={{ color: C.sub }}>
        記録を切り替えると、同じ試行数までの結果を比べられます。
      </figcaption>
    </figure>
  );
}
