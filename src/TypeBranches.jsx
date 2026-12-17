import { useState } from "react";
import { C } from "./theme.js";

function Options({ label, choices, value, select }) {
  return (
    <div role="group" aria-label={label} className="mb-3">
      <p className="mb-1.5 font-bold">{label}</p>
      <div className="flex flex-wrap gap-1.5">
        {choices.map((choice) => (
          <button key={choice} type="button" aria-pressed={choice === value} onClick={() => select(choice)}
            className="min-h-11 grow basis-16 rounded-lg border px-1 py-1.5 font-bold"
            style={{ borderColor: C.purpleDeep, background: choice === value ? C.purpleDeep : "white", color: choice === value ? "white" : C.purpleDeep }}>
            <code>{choice}</code>
          </button>
        ))}
      </div>
    </div>
  );
}

// この例の2つの入力型と、3通りのゼロを比べる。
const literalTypes = { "0": "Int64", "0.0": "Float64" };
const format = (value, type) => value.toFixed(type === "Float64" ? 1 : 0);

export default function TypeBranches() {
  const [inputType, setInputType] = useState("Float64");
  const [zero, setZero] = useState("0");
  const zeroType = literalTypes[zero] ?? inputType;
  const stable = zeroType === inputType;

  return (
    <figure aria-label="入力と返り値の型を比べる" className="my-4 rounded-xl border p-3 text-sm max-[360px]:-mx-4 max-[360px]:px-2"
      style={{ borderColor: C.line, background: "#FAF8F4", color: C.body, overflowWrap: "anywhere" }}>
      <Options label="入力 d の型" choices={["Float64", "Int64"]} value={inputType} select={setInputType} />
      <Options label="差が0以下のときに返す値" choices={["0", "0.0", "zero(d)"]} value={zero} select={setZero} />
      <div role="status" aria-atomic="true">
        <code className="block rounded-lg px-1 py-2 text-center font-bold" style={{ color: C.purpleDeep, background: C.purpleSoft }}>
          d &gt; 0 ? d : {zero}
        </code>
        <ul className="my-2 grid gap-1.5" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 9rem), 1fr))" }}>
          {[40, 0, -10].map((d) => {
            const resultType = d > 0 ? inputType : zeroType;
            return (
              <li key={d} className="rounded-lg border bg-white px-1 py-2 text-center" style={{ borderColor: C.line }}>
                <div className="text-xs">差 <code className="font-bold">{format(d, inputType)}</code></div>
                <div className="my-1">遅れ <code className="font-bold">{format(Math.max(d, 0), resultType)}</code></div>
                <code className="font-bold" style={{ color: resultType === "Int64" ? C.ink : C.purpleDeep }}>{resultType}</code>
              </li>
            );
          })}
        </ul>
        <p className="rounded-lg p-2 leading-6" style={{ background: stable ? C.greenSoft : "white", color: stable ? C.greenText : C.ink }}>
          <strong>{stable ? "返り値の型は1つ" : "返り値の型は2つ"}</strong>
          <span className="block">{stable ? "どちらの分岐でも " + inputType + " です。" :
            "正なら " + inputType + "、0以下なら " + zeroType + " です。"}</span>
        </p>
      </div>
      <figcaption className="mt-2 text-xs leading-5" style={{ color: C.sub }}>
        差と遅れの単位はミリ秒です。3つの例は、同じ入力の型で比べています。
      </figcaption>
    </figure>
  );
}
