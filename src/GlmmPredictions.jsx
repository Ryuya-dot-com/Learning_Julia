import { useState } from "react";
import { C } from "./theme.js";
import { codes, people, items, predictions } from "./data/glmmPredictions.js";

const percent = (p) => (100 * p).toFixed(1);
const odds = (p) => p / (1 - p);

function Selector({ label, prefix, count, value, change }) {
  return (
    <label className="flex min-w-0 grow basis-24 flex-col gap-1 font-bold">
      {label}
      <select value={value} onChange={(event) => change(Number(event.target.value))}
        className="min-h-11 rounded-lg border bg-white px-2" style={{ borderColor: C.edge }}>
        {Array.from({ length: count }, (_, i) => <option value={i + 1} key={i}>{prefix}{i + 1}</option>)}
      </select>
    </label>
  );
}

function ProbabilityRow({ title, pair: [a, b] }) {
  return (
    <div className="rounded-lg border bg-white p-3" style={{ borderColor: C.line }}>
      <p className="font-bold">{title}</p>
      <div className="mx-2 mt-3 mb-2" aria-hidden="true">
        <div className="relative h-1 rounded-full" style={{ background: C.track }}>
          <div className="absolute h-1" style={{ left: percent(a) + "%", width: percent(b - a) + "%", background: C.edge }} />
          <span className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ left: percent(a) + "%", background: C.purpleDeep }} />
          <span className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2" style={{ left: percent(b) + "%", background: C.greenText }} />
        </div>
        <div className="mt-1 flex justify-between text-xs" style={{ color: C.sub }}><span>0%</span><span>50%</span><span>100%</span></div>
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 font-bold">
        <span style={{ color: C.purpleDeep }}>● A {percent(a)}%</span>
        <span style={{ color: C.greenText }}>■ B {percent(b)}%</span>
        <span>差 {percent(b - a)}ポイント</span>
        <span>オッズ比 {(odds(b) / odds(a)).toFixed(3)}</span>
      </div>
    </div>
  );
}

export default function GlmmPredictions() {
  const [person, setPerson] = useState(1);
  const [item, setItem] = useState(1);
  const [coding, setCoding] = useState(0);
  const result = predictions(person, item, coding);
  return (
    <figure aria-label="二項GLMMの予測確率を比べる" className="my-4 rounded-xl border p-3 text-sm leading-6 tabular-nums max-[360px]:-mx-4 max-[360px]:px-2"
      style={{ color: C.body, background: "#FAF8F4", borderColor: C.line, overflowWrap: "anywhere" }}>
      <div className="mb-3 flex flex-wrap gap-3">
        <Selector label="参加者" prefix="S" count={people} value={person} change={setPerson} />
        <Selector label="項目" prefix="I" count={items} value={item} change={setItem} />
      </div>
      <div className="space-y-2">
        <div aria-live="polite" aria-atomic="true">
          <ProbabilityRow title={`S${person} と I${item}（観測は条件${result.observed}のみ）`} pair={result.known} />
        </div>
        <ProbabilityRow title="両ランダム切片を0に固定" pair={result.zero} />
        <ProbabilityRow title="新しい人と項目の分布で平均" pair={result.marginal} />
      </div>
      <figcaption className="mt-2">点は成功確率、線は同じ対象でのAとBを結んでいます。差は丸める前のBからAを引き、オッズ比はBのオッズをAのオッズで割ります。点推定のみを表示しています。</figcaption>
      <div className="mt-4 border-t pt-3" style={{ borderColor: C.line }}>
        <p className="mb-2 font-bold">AとBのコードを変える</p>
        <div className="flex flex-wrap gap-2" role="group" aria-label="条件の符号化">
          {codes.map(([a, b], i) => (
            <button key={i} type="button" aria-pressed={coding === i} onClick={() => setCoding(i)}
              className="min-h-11 grow rounded-lg border px-2 font-bold"
              style={{ color: coding === i ? "white" : C.purpleDeep, background: coding === i ? C.purpleDeep : "white", borderColor: C.purpleDeep }}>
              {a} と {b}
            </button>
          ))}
        </div>
        <div aria-live="polite" aria-atomic="true" className="mt-2">
          <p className="font-bold">固定効果の切片 {result.intercept.toFixed(3)}　傾き {result.slope.toFixed(3)}</p>
          <p>{["切片はAのロジットです。傾きがそのままロジット差です。", "切片は2条件のロジットの中点です。傾きは変わりません。", "間隔が2なので傾きは半分、ロジット差は傾きの2倍です。"][coding]} 同じモデルを別のコードで表しているので、上の確率は変わりません。</p>
        </div>
      </div>
    </figure>
  );
}
