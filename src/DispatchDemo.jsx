import { useState } from "react";
import { C } from "./theme.js";

function Argument({ label, values, index, choose }) {
  return (
    <div role="group" aria-label={label} className="min-w-0 flex-1 basis-48">
      <p className="mb-2 text-balance font-bold">{label}</p>
      <div className="flex flex-wrap gap-1.5">
        {values.map((value, i) => (
          <button key={value} type="button" aria-pressed={index === i} onClick={() => choose(i)}
            className="min-h-11 min-w-0 grow rounded-lg border px-2 py-1.5"
            style={{ borderColor: C.purpleDeep, background: index === i ? C.purpleDeep : "white", color: index === i ? "white" : C.purpleDeep }}>
            <span className="block text-xs">{i ? "配列" : "数"}</span>
            <code className="font-bold">{value}</code>
          </button>
        ))}
      </div>
    </div>
  );
}

const times = ["540", "[510, 540]"];
const references = ["500", "[500, 550]"];
const types = ["Real", "AbstractVector"];
const answers = [["40", "[40, -10]"], ["[10, 40]", "[10, -10]"]];

export default function DispatchDemo() {
  const [x, setX] = useState(0);
  const [y, setY] = useState(0);
  const [added, setAdded] = useState(false);
  const pair = x === 1 && y === 1;
  const missing = pair && !added;
  const call = <>gap(<wbr />{times[x]}, {references[y]})</>;
  const method = <>gap(<wbr />x::<wbr />{types[x]}, y::<wbr />{types[y]}) = x {x === y ? "-" : ".-"} y</>;

  return (
    <figure aria-label="引数の型とメソッド" className="my-4 rounded-xl border p-3 text-sm max-[360px]:-mx-4 max-[360px]:px-[6px]"
      style={{ background: "#FAF8F4", color: C.body, borderColor: C.line, overflowWrap: "anywhere" }}>
      <div className="flex flex-wrap gap-3">
        <Argument label="第1引数 x（反応時間）" values={times} index={x} choose={setX} />
        <Argument label="第2引数 y（基準）" values={references} index={y} choose={setY} />
      </div>
      <div role="status" aria-atomic="true" className="my-3 max-[360px]:text-xs max-[360px]:[&>div]:px-[6px] max-[360px]:[&_code]:tracking-tight">
        <div className="rounded-t-xl bg-white p-3">
          <div className="mb-1 text-xs font-bold" style={{ color: C.sub }}>呼び出し</div>
          <code className="font-bold">{call}</code>
        </div>
        <div className="p-3" style={{ background: C.purpleSoft, color: C.purpleDeep }}>
          <div className="mb-1 text-xs font-bold">選ばれるメソッド（全{added ? 4 : 3}件）</div>
          {missing ? <p>配列と配列を受け取る定義がありません。</p> : <code>{method}</code>}
        </div>
        <div className="rounded-b-xl p-3" style={{ background: missing ? C.redSoft : C.greenSoft, color: missing ? C.redText : C.greenText }}>
          <div className="mb-1 text-xs font-bold">{missing ? "エラー" : "差（ミリ秒）"}</div>
          <code className="text-base font-bold">{missing ? "MethodError" : answers[x][y]}</code>
        </div>
      </div>
      {pair && (
        <button type="button" onClick={() => setAdded(!added)}
          className="min-h-11 w-full rounded-xl border bg-white px-2 py-2 font-bold"
          style={{ borderColor: C.purpleDeep, color: C.purpleDeep }}>
          {added ? "3つに戻す" : "4つ目を追加"}
        </button>
      )}
      <figcaption className="mt-2 text-xs leading-5" style={{ color: C.sub }}>
        この図では4通りの呼び出しを試せます。メソッドの追加は図の中だけに反映されます。
      </figcaption>
    </figure>
  );
}
