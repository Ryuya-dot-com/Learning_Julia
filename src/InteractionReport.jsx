import { useState } from "react";
import { C } from "./theme.js";
import { groups, compareAverages, interactionRows, interactionCsv } from "./data/interaction.js";

const inkA = "#176664";
const inkB = "#993F1D";
const panel = { background: C.paper, color: C.ink, border: "1px solid " + C.line };
const fmt = (value) => value.toFixed(1).replace("-", "−");
const limits = (row) => fmt(row.lower) + "〜" + fmt(row.upper);

function Toggle({ label, options, second, change }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((option, i) => (
        <button type="button" key={option} aria-pressed={second === Boolean(i)}
          onClick={() => change(Boolean(i))}
          className="min-h-11 rounded-xl px-4 py-2 text-sm font-bold"
          style={{ border: "1px solid " + C.purpleDeep, color: second === Boolean(i) ? "#fff" : C.purpleDeep,
            background: second === Boolean(i) ? C.purpleDeep : "#fff" }}>
          {option}
        </button>
      ))}
    </div>
  );
}

function ScaleFigure() {
  const [ratio, setRatio] = useState(false);
  return (
    <figure className="my-5 rounded-2xl p-3 sm:p-5" style={panel}>
      <Toggle label="条件の比較に使う尺度" options={["確率差", "オッズ比"]} second={ratio} change={setRatio} />
      <div aria-live="polite" aria-atomic="true">
        {groups.map(({ name, a, b }) => (
          <div className="mt-3 rounded-xl bg-white p-3 text-sm" key={name}>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-1 font-bold">
              <span>{name}</span>
              <span style={{ color: C.purpleDeep }}>
                {ratio ? "B ÷ A　" + (b * (100 - a)) / (a * (100 - b)) + "倍" : "B − A　" + (b - a) + "ポイント"}
              </span>
            </div>
            {ratio ? (
              <div className="flex flex-wrap gap-x-6 gap-y-2 tabular-nums">
                <span style={{ color: inkA }}>A　{a}/{100 - a}</span>
                <span style={{ color: inkB }}>B　{b}/{100 - b}</span>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap gap-x-6 gap-y-1 tabular-nums">
                  <span style={{ color: inkA }}>● A　{a}%</span>
                  <span style={{ color: inkB }}>◆ B　{b}%</span>
                </div>
                <div aria-hidden="true" className="relative mx-1 mt-4 h-4">
                  <div className="absolute inset-x-0 top-1/2 h-px" style={{ background: C.edge }} />
                  <div className="absolute top-1/2 h-1 -translate-y-1/2" style={{ left: a + "%", width: (b - a) + "%", background: C.purple }} />
                  <span className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ left: a + "%", background: inkA }} />
                  <span className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rotate-45" style={{ left: b + "%", background: inkB }} />
                </div>
                <div aria-hidden="true" className="flex justify-between text-xs" style={{ color: C.sub }}>
                  <span>0%</span><span>50%</span><span>100%</span>
                </div>
              </>
            )}
          </div>
        ))}
        <figcaption className="mt-3 text-sm leading-6" style={{ color: C.body }}>
          {ratio ? "分数は各条件の正答者数を誤答者数で割ったオッズです。経験群ごとにBのオッズをAのオッズで割ります。"
            : "各点は別々の100人の正答率です。横線は同じ経験群の2条件を結び、線の長さが確率差を示します。"}
        </figcaption>
      </div>
    </figure>
  );
}

function AverageComparison({ percent, reverse, direction }) {
  const { standardized, atMean } = compareAverages(percent / 100, reverse);
  const code = (100 - percent) / 100;
  return (
    <details className="mt-3 rounded-xl bg-white px-3 text-sm leading-6">
      <summary className="cursor-pointer py-3 font-bold" style={{ color: C.purpleDeep }}>
        平均する順番を比べる
      </summary>
      <p>上のスライダーで経験少の割合を変えてみましょう。経験少のコードは0、経験多は1です。</p>
      <div aria-live="polite" aria-atomic="true" className="pb-3 tabular-nums">
        {[
          ["群ごとの確率を平均", standardized],
          ["経験のコードを平均値 " + code + " に固定", atMean],
        ].map(([title, pair]) => (
          <div key={title} className="mt-3 border-l-2 pl-3" style={{ borderColor: C.purpleDeep }}>
            <p className="font-bold">{title}</p>
            <p>A {fmt(pair.a)}%　B {fmt(pair.b)}%</p>
            <p>{direction} は{fmt(pair.gap)}ポイント</p>
          </div>
        ))}
        <p className="mt-3">{percent === 0 || percent === 100
          ? "全員が同じ経験群なので、2通りの予測は一致します。"
          : "経験のコードが " + code + " の人はいません。表の重み付き平均には、群ごとの確率を平均した値を使います。"}</p>
      </div>
    </details>
  );
}

function ResultsTable() {
  const [percent, setPercent] = useState(80);
  const [reverse, setReverse] = useState(false);
  const share = percent / 100;
  const rows = interactionRows(share, reverse);
  const [few, many, diff, avg] = rows;
  const direction = reverse ? "A − B" : "B − A";
  return (
    <section aria-label="条件と構成比を変える結果表" className="my-5 min-w-0 rounded-2xl p-3 sm:p-5" style={panel}>
      <Toggle label="引き算の向き" options={["B − A", "A − B"]} second={reverse} change={setReverse} />
      <label className="mt-4 block text-sm font-bold">
        対象集団のうち経験が少ない人の割合　{percent}%
        <input type="range" min="0" max="100" step="5" value={percent} aria-valuetext={percent + "%"}
          className="block h-11 w-full" style={{ accentColor: C.purpleDeep }}
          onChange={(event) => setPercent(Number(event.target.value))} />
      </label>
      <div className="flex flex-wrap items-center justify-between gap-x-3 text-xs">
        <span>経験多は{100 - percent}%</span>
        <button type="button" className="min-h-11 font-bold underline" style={{ color: C.purpleDeep }}
          onClick={() => { setPercent(80); setReverse(false); }}>Juliaの例に戻す</button>
      </div>
      <table className="w-full table-fixed text-right text-xs leading-6 tabular-nums sm:text-sm">
        <caption className="mb-2 text-left text-sm font-bold">正答確率の差（{direction}、単位はポイント）</caption>
        <thead>
          <tr style={{ color: C.body }}>
            <th scope="col" className="w-[32%] text-left">比較</th>
            <th scope="col" className="w-[23%]">推定値</th>
            <th scope="col">95%信頼区間</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} style={{ borderTop: "1px solid " + C.line,
              background: row.id === "weighted" ? C.purpleSoft : "transparent" }}>
              <th scope="row" className="py-2 text-left">{row.label}</th>
              <td>{fmt(row.estimate)}</td>
              <td><span>{fmt(row.lower)}</span>〜<wbr /><span>{fmt(row.upper)}</span></td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-3 text-xs leading-6" style={{ color: C.body }}>
        架空の400人、各組100人。差の差は経験多の条件差から経験少の条件差を引いた値です。区間は独立な4組の二項割合を使った比較ごとの近似区間です。
      </p>
      <AverageComparison percent={percent} reverse={reverse} direction={direction} />
      <div className="mt-4 rounded-xl bg-white p-3 text-sm leading-7" aria-live="polite" aria-atomic="true">
        <p className="mb-1 font-bold" style={{ color: C.purpleDeep }}>本文に書くなら</p>
        <p>正答確率の差（{direction}）は経験少で{fmt(few.estimate)}ポイント、経験多で{fmt(many.estimate)}ポイントだった。
          差の差は{fmt(diff.estimate)}ポイント（95%信頼区間 {limits(diff)}）で、区間は0を含んだ。</p>
        <p className="mt-2">経験少を{percent}%、経験多を{100 - percent}%として両条件を標準化すると、
          平均の確率差（{direction}）は{fmt(avg.estimate)}ポイント（95%信頼区間 {limits(avg)}）だった。</p>
      </div>
      <a className="mt-2 inline-flex min-h-11 items-center text-sm font-bold underline" style={{ color: C.purpleDeep }}
        href={"data:text/csv;charset=utf-8," + encodeURIComponent(interactionCsv(rows, share, reverse))}
        download="interaction-table.csv">↓ この比較の結果表をCSVで保存</a>
    </section>
  );
}

export default function InteractionReport({ view }) {
  return view === "figure" ? <ScaleFigure /> : <ResultsTable />;
}
