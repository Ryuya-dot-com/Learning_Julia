import { useState } from "react";
import { C, MONO } from "./theme.js";

function ArrayValues({ values, changed }) {
  const mean = values.reduce((total, x) => total + x, 0) / values.length;
  return (
    <div className="min-w-0 rounded-xl border py-2 text-center tabular-nums"
      style={{ borderColor: changed ? C.purple : C.line, background: changed ? C.purpleSoft : "white" }}>
      <div className="text-xs" style={{ color: C.sub }}>先頭</div>
      <strong className="text-base" style={{ color: changed ? C.purpleDeep : C.ink }}>{values[0].toFixed(1)}</strong>
      <div className="mt-1 flex flex-wrap items-baseline justify-center gap-x-1 text-sm">
        <span className="text-xs">平均</span>
        <b>{mean.toFixed(1)}</b>
      </div>
    </div>
  );
}

function ArrayMap({ rt, work, changed }) {
  const shared = rt === work;
  const assignment = shared ? "work = rt" : "work = copy(rt)";
  return (
    <div role="group" aria-label={assignment} className="min-w-0 flex-1 rounded-xl border p-2 sm:p-3"
      style={{ borderColor: C.line, background: "#FAF8F4", flexBasis: "15rem" }}>
      <div className="mb-3 text-center text-sm font-bold" style={{ fontFamily: MONO }}>
        {assignment}
      </div>
      <div className={shared ? "grid grid-cols-2 gap-2" : "flex flex-wrap gap-2"}>
        {["rt", "work"].map((name) => (
          <div key={name} className="flex-1 basis-20 text-center">
            <code className="block rounded-lg py-1 text-sm font-bold text-white" style={{ background: C.purpleDeep }}>{name}</code>
            {!shared && (
              <>
                <svg aria-hidden="true" className="mx-auto h-8" viewBox="0 0 18 32" fill="none" stroke={C.purpleDeep} strokeWidth="2">
                  <path d="M9 0 V29 M2 22 L9 29 L16 22" />
                </svg>
                <ArrayValues values={name === "rt" ? rt : work} changed={changed && name === "work"} />
              </>
            )}
          </div>
        ))}
      </div>
      {shared && (
        <>
          <svg aria-hidden="true" className="h-8 w-full" viewBox="0 0 200 32" preserveAspectRatio="none"
            fill="none" stroke={C.purpleDeep} strokeWidth="2" strokeLinejoin="round">
            <path d="M49 0 V12 H151 V0 M100 12 V29 M94 22 L100 29 L106 22" />
          </svg>
          <ArrayValues values={rt} changed={changed} />
        </>
      )}
      <p className="mt-2 text-center text-xs leading-5">{shared ? "同じ配列" : "別々の配列"}</p>
    </div>
  );
}

export default function ArrayCopyDiagram({ values, replacement }) {
  const [changed, setChanged] = useState(false);
  // 各操作は元の記録から再現し、レッスンデータは変更しない。
  const work = [...values];
  if (changed) work[0] = replacement;
  return (
    <figure className="my-4 text-sm max-[360px]:-mx-2" style={{ color: C.body }} aria-label="配列の共有とコピーを比べる">
      <button type="button" onClick={() => setChanged(!changed)}
        className="mx-auto block min-h-11 max-w-full rounded-xl px-2 sm:px-4 py-2 font-bold text-white"
        style={{ background: C.purpleDeep }}>
        {changed ? "変更前に戻す" : "先頭を変える"}
      </button>
      <div className="my-3 flex flex-wrap gap-3">
        <ArrayMap rt={work} work={work} changed={changed} />
        <ArrayMap rt={values} work={work} changed={changed} />
      </div>
      <figcaption className="text-center text-sm leading-6" aria-live="polite" aria-atomic="true">
        {changed
          ? "共有すると rt の先頭と平均も変わります。コピーすると変わるのは work だけです。"
          : "変更前はどの配列でも先頭の値と平均が同じです。"}
        <span className="block text-xs" style={{ color: C.sub }}>単位はミリ秒です。</span>
      </figcaption>
    </figure>
  );
}
