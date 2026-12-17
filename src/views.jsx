import { lazy, Suspense, useState, useEffect, useMemo, useRef, useId } from "react";
import { C, MONO } from "./theme.js";
import { repairCode, repairScript } from "./repairs.js";
import { formatHashRoute } from "./route.js";
import { isCodey } from "./highlight.js";
import { seededOrder } from "./shuffle.js";
import { T, CodeBlock, TriDots, Btn, ResetButton, Feedback } from "./components.jsx";
import ConsoleScreen from "./ConsoleScreen.jsx";
import { SECTIONS } from "./data/sections.js";
import { CHEATS, CHEAT_GROUPS } from "./data/cheats.js";
import {
  LEARNING_PATHS,
  ROSETTA_GROUPS,
  R_PACKAGES,
  ROSETTA_ITEMS,
  STARTER_RECIPES,
  WHY_JULIA_SCALES,
  WHY_JULIA_WORKLOADS,
  computeWhyJuliaSeries,
} from "./data/toolkit.js";
import { LESSON_CATALOG } from "./data/lessons/catalog.js";
import { buildLessonItems } from "./data/lessons/registry.js";
import { filterLessons, filterLessonsByPath, filterCheats, countCheatRows, filterRosetta } from "./search.js";

/* ============================================================
   練習問題コンポーネント
   ============================================================ */

function ChoiceEx({ ex, seedKey, solved, onAnswer }) {
  const [sel, setSel] = useState(solved ? ex.ans : null);
  const [status, setStatus] = useState(solved ? "correct" : "idle");
  const [showHint, setShowHint] = useState(false);
  // シードに問題文だけを使うと、同一文面の問題どうしで正解が同じ位置に固定される(監査A3)。
  // レッスンidと問indexを混ぜて、問題ごとに独立した並びにする
  const order = useMemo(() => seededOrder(ex.opts.length, seedKey + ":" + ex.q), [ex, seedKey]);

  const pick = (i) => {
    if (status === "correct") return;
    setSel(i);
    if (i === ex.ans) {
      setStatus("correct");
      onAnswer(true);
    } else {
      onAnswer(false);
      setStatus("wrong");
    }
  };

  return (
    <div>
      <p className="mb-1 text-base font-bold leading-relaxed" style={{ color: C.ink }}>
        <T>{ex.q}</T>
      </p>
      {ex.code && <CodeBlock code={ex.code} />}
      <div className="mt-4 flex flex-col gap-2.5">
        {order.map((oi, pos) => {
          const o = ex.opts[oi];
          const correctPick = status === "correct" && oi === ex.ans;
          const wrongPick = status === "wrong" && sel === oi;
          let st = { background: "#FFFFFF", border: "1.5px solid " + C.line, color: C.ink };
          if (correctPick) st = { background: C.greenSoft, border: "1.5px solid " + C.green, color: C.greenText };
          else if (wrongPick) st = { background: C.redSoft, border: "1.5px solid " + C.red, color: C.redText };
          return (
            <button
              key={oi}
              onClick={() => pick(oi)}
              disabled={status === "correct"}
              aria-pressed={sel === oi}
              className="flex items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-semibold disabled:cursor-default"
              style={{ ...st, opacity: status === "correct" && !correctPick ? 0.5 : 1 }}
            >
              <span
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold"
                style={
                  correctPick
                    ? { background: C.greenText, color: "#FFFFFF" }
                    : wrongPick
                    ? { background: C.red, color: "#FFFFFF" }
                    : { background: C.purpleSoft, color: C.purpleDeep }
                }
              >
                {correctPick ? "✓" : wrongPick ? "✕" : String.fromCharCode(65 + pos)}
              </span>
              <span style={isCodey(o) ? { fontFamily: MONO } : undefined}>{o}</span>
            </button>
          );
        })}
      </div>
      <Feedback
        status={status}
        why={ex.why}
        hint={ex.hint}
        showHint={showHint}
        onHint={() => setShowHint(true)}
      />
    </div>
  );
}

function RepairExample({ ex, value, correct }) {
  return (
    <>
      <p className="mt-2 text-sm leading-6" style={{ color: C.body, overflowWrap: "anywhere" }}>
        入力欄の <code>{ex.initial}</code> を書き換えると、コードに反映されます。
        答え合わせは登録した書き方と照合します。入力したコードは実行されません。
      </p>
      <CodeBlock code={repairCode(ex, value)} copyable={correct} />
      <dl className="flex flex-wrap gap-2">
        {[["修正前の出力", ex.before], ...(correct ? [["修正後の出力", ex.after]] : [])].map(([label, text]) => (
          <div key={label} className="min-w-0 grow rounded-xl px-3 py-2" style={{ background: C.paper }}>
            <dt className="text-xs font-bold" style={{ color: C.sub }}>{label}</dt>
            <dd className="mt-1 whitespace-pre-wrap text-sm" style={{ fontFamily: MONO, overflowWrap: "anywhere" }}>{text}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}

function RepairPractice({ ex, filename }) {
  return (
    <details className="mt-3 text-sm leading-6" style={{ color: C.body, overflowWrap: "anywhere" }}>
      <summary className="min-h-11 cursor-pointer py-3 font-bold" style={{ color: C.purpleDeep }}>
        手元のJuliaで直す（.jl）
      </summary>
      <div className="flex flex-wrap gap-x-4 font-bold underline" style={{ color: C.purpleDeep }}>
        <a className="inline-flex min-h-11 items-center" download={filename}
          href={"data:text/plain;charset=utf-8," + encodeURIComponent(repairScript(ex))}>
          ↓ 修正前のコードを保存
        </a>
        {ex.trials && <a className="inline-flex min-h-11 items-center" download
          href={import.meta.env.BASE_URL + "data/rt_data.csv"}>↓ rt_data.csv を保存</a>}
      </div>
      <p>
        {ex.trials && "CSVも同じフォルダに置きます。"}
        保存先でJuliaを起動し、<code>julia&gt;</code> で <code>include("{filename}")</code> を実行します。
        ファイルをエディタで直して保存し、もう一度実行して出力を比べてください。
      </p>
    </details>
  );
}

function FillEx({ ex, solved, onAnswer, filename }) {
  const questionId = useId();
  const [val, setVal] = useState(solved ? ex.show : ex.initial ?? "");
  const repair = ex.initial !== undefined;
  const [status, setStatus] = useState(solved ? "correct" : "idle");
  const [showHint, setShowHint] = useState(false);

  const check = () => {
    if (status === "correct") return;
    // NFKC正規化で全角英数・全角記号(＝ など)を半角に写像する。
    // 日本語IMEの学生が全角のまま入力しても正答を受理する(監査A1)
    const v = val.normalize("NFKC").trim();
    if (!v) return;
    if (ex.accept.includes(v)) {
      setStatus("correct");
      setVal(ex.show);
      onAnswer(true);
    } else {
      onAnswer(false);
      setStatus("wrong");
    }
  };

  return (
    <div>
      <p id={questionId} className="mb-1 text-base font-bold leading-relaxed" style={{ color: C.ink }}>
        <T>{ex.q}</T>
      </p>
      {repair ? (
        <RepairExample ex={ex} value={val} correct={status === "correct"} />
      ) : ex.code && <CodeBlock code={ex.code} />}
      <div className="mt-4 flex flex-col items-stretch gap-2 sm:flex-row">
        <input
          value={val}
          onChange={(e) => {
            setVal(e.target.value);
            if (status === "wrong") setStatus("idle");
          }}
          onKeyDown={(e) => {
            // IME変換確定のEnterで解答が送信されないようにガードする(監査A2)
            if (e.nativeEvent.isComposing || e.keyCode === 229) return;
            if (e.key === "Enter") check();
          }}
          disabled={status === "correct"}
          aria-label={ex.placeholder || "答えを入力"}
          aria-describedby={questionId}
          aria-invalid={status === "wrong"}
          placeholder={ex.placeholder || "答えを入力"}
          className="min-w-0 w-full rounded-xl px-4 py-3 text-sm"
          style={{
            border:
              "1.5px solid " +
              (status === "correct" ? C.green : status === "wrong" ? C.red : C.edge),
            background: status === "correct" ? C.greenSoft : "#FFFFFF",
            color: status === "correct" ? "#2B7A1E" : C.ink,
            fontFamily: MONO,
          }}
        />
        <Btn onClick={check} disabled={status === "correct" || !val.trim()} className="shrink-0">
          答え合わせ
        </Btn>
      </div>
      <Feedback
        status={status}
        why={ex.why}
        hint={ex.hint}
        showHint={showHint}
        onHint={() => setShowHint(true)}
      />
      {repair && <RepairPractice ex={ex} filename={filename} />}
    </div>
  );
}

// tf形式: 3つの記述それぞれに○×を付け、全問正解でクリア(ロードマップ仕様5節)。
// 判定時は項目別の正誤と解説を必ず開示する。「初見で全問正解」は別フラグで記録する2層設計
function TfEx({ ex, solved, firstTry, onAnswer }) {
  const statementId = useId();
  const [marks, setMarks] = useState(() => (solved ? ex.items.map((it) => it.a) : ex.items.map(() => null)));
  const [checked, setChecked] = useState(solved);
  const [status, setStatus] = useState(solved ? "correct" : "idle");
  const [showHint, setShowHint] = useState(false);

  const setMark = (i, v) => {
    if (status === "correct") return;
    const next = marks.slice();
    next[i] = v;
    setMarks(next);
    setChecked(false);
    if (status === "wrong") setStatus("idle");
  };

  const judge = () => {
    if (status === "correct" || marks.some((m) => m === null)) return;
    setChecked(true);
    if (ex.items.every((it, i) => marks[i] === it.a)) {
      setStatus("correct");
      onAnswer(true);
    } else {
      onAnswer(false);
      setStatus("wrong");
    }
  };

  const rightCount = ex.items.filter((it, i) => marks[i] === it.a).length;

  return (
    <div>
      <p className="mb-1 text-base font-bold leading-relaxed" style={{ color: C.ink }}>
        <T>{ex.q}</T>
      </p>
      {ex.code && <CodeBlock code={ex.code} />}
      <div className="mt-4 flex flex-col gap-3">
        {ex.items.map((it, i) => {
          const judged = checked || status === "correct";
          const right = judged && marks[i] === it.a;
          const wrong = judged && marks[i] !== it.a;
          return (
            <div
              key={i}
              className="rounded-xl p-3"
              style={{
                background: right ? C.greenSoft : wrong ? C.redSoft : "#FFFFFF",
                border: "1.5px solid " + (right ? C.green : wrong ? C.red : C.line),
              }}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <p id={`${statementId}-${i}`} className="min-w-0 flex-1 pt-1 text-sm leading-6" style={{ color: C.ink }}>
                  <T>{it.s}</T>
                </p>
                <div className="flex shrink-0 gap-1.5" role="group" aria-label={`記述${i + 1}の判定`}>
                  {[
                    { v: true, label: "○" },
                    { v: false, label: "×" },
                  ].map(({ v, label }) => (
                    <button
                      key={label}
                      onClick={() => setMark(i, v)}
                      disabled={status === "correct"}
                      aria-pressed={marks[i] === v}
                      aria-label={`記述${i + 1}を「${v ? "正しい" : "まちがい"}」にする`}
                      aria-describedby={`${statementId}-${i}`}
                      className="flex h-10 w-10 items-center justify-center rounded-full text-sm font-bold disabled:cursor-default"
                      style={
                        marks[i] === v
                          ? { background: C.purpleDeep, color: "#FFFFFF" }
                          : { background: "#FFFFFF", border: "1.5px solid " + C.edge, color: C.body }
                      }
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              {judged && (
                <p className="mt-2 text-xs leading-5" style={{ color: right ? "#2E5626" : C.redText }}>
                  {right ? "○ " : "✕ "}
                  <T>{it.why}</T>
                </p>
              )}
            </div>
          );
        })}
      </div>
      <div className="mt-4">
        <Btn onClick={judge} disabled={status === "correct" || marks.some((m) => m === null)}>
          答え合わせ
        </Btn>
      </div>
      <Feedback status={status} showHint={showHint}>
        {status === "correct" && (
          <div className="pop mt-4 rounded-xl p-4" style={{ background: C.greenSoft, border: "1px solid #BFE3B4" }}>
            <p className="text-sm font-bold" style={{ color: C.greenText }}>
              全問正解です!{firstTry && " 初見でパーフェクトでした。"}
            </p>
          </div>
        )}
        {checked && status === "wrong" && (
          <div className="rise mt-4 rounded-xl p-4" style={{ background: "#FFF7E8", border: "1px solid #F1DFB8" }}>
            <p className="mb-1.5 text-sm font-bold" style={{ color: "#82590F" }}>
              {rightCount} / {ex.items.length} 問が合っています。各記述の解説を読んで、もう一度。
            </p>
            {showHint ? (
              <p className="text-sm leading-relaxed" style={{ color: "#7A5A1A" }}>
                ヒント:<T>{ex.hint}</T>
              </p>
            ) : (
              <button
                className="inline-flex min-h-11 items-center text-sm font-bold underline"
                style={{ color: "#82590F" }}
                onClick={() => setShowHint(true)}
              >
                ヒントを見る
              </button>
            )}
          </div>
        )}
      </Feedback>
    </div>
  );
}

/* ============================================================
   レッスン画面
   ============================================================ */

const ArrayCopyDiagram = lazy(() => import("./ArrayCopyDiagram.jsx"));
const GlmmPredictions = lazy(() => import("./GlmmPredictions.jsx"));
const TypeBranches = lazy(() => import("./TypeBranches.jsx"));
const DispatchDemo = lazy(() => import("./DispatchDemo.jsx"));
const LoopTrace = lazy(() => import("./LoopTrace.jsx"));
const EyeTime = lazy(() => import("./EyeTime.jsx"));
const GammCurves = lazy(() => import("./GammCurves.jsx"));
const InteractionReport = lazy(() => import("./InteractionReport.jsx"));

function Readings({ readings }) {
  return (
    <aside aria-label="この問いを文献で深める" className="my-4 rounded-xl p-4 text-sm leading-6"
      style={{ background: C.purpleSoft, color: C.body, overflowWrap: "anywhere" }}>
      <p className="font-bold" style={{ color: C.purpleDeep }}>この問いを文献で深める</p>
      {readings.map(({ author, title, url, guide, doi }) => (
        <div className="mt-2" key={url}>
          <p>{guide}</p>
          <p className="mt-2 text-xs leading-5">{author}</p>
          <a className="block py-1 font-bold underline" style={{ color: C.purpleDeep }}
            href={url} target="_blank" rel="noreferrer">{title} ↗</a>
          {doi && <a className="inline-block py-1 text-xs underline" href={"https://doi.org/" + doi}
            target="_blank" rel="noreferrer">DOI　{doi}</a>}
        </div>
      ))}
    </aside>
  );
}

function PageBody({ page, compareR = false }) {
  const image = page.fig && (
    <img src={import.meta.env.BASE_URL + page.fig.src} alt={page.fig.alt} decoding="async"
      className="mx-auto block h-auto w-full max-w-full rounded-lg bg-white" />
  );
  return (
    <>
      {(page.b || []).map((s, i) => (
        <p key={i} className="mb-3 text-sm leading-7" style={{ color: C.body }}>
          <T>{s}</T>
        </p>
      ))}
      {page.download && (
        <a
          href={import.meta.env.BASE_URL + page.download.path}
          download
          className="mb-4 inline-flex min-h-11 items-center rounded-full px-5 py-2.5 text-sm font-bold transition-opacity hover:opacity-85"
          style={{ background: C.purple, color: "#FFFFFF" }}
        >
          ↓ {page.download.label}
        </a>
      )}
      {page.code && <CodeBlock code={page.code} output={page.out} error={page.err} lang={page.lang} />}
      {page.screen && <ConsoleScreen key={page.screen} name={(page.lang === "R" ? "r-" : "julia-") + page.screen} />}
      {page.rNote && (
        <details open={compareR} className="my-4 rounded-xl px-4 text-sm" style={{ background: C.purpleSoft }}>
          <summary className="min-h-11 cursor-pointer py-3 font-bold" style={{ color: C.purpleDeep }}>
            Rの書き方と比べる
          </summary>
          <p className="pb-4 leading-7" style={{ color: C.body, overflowWrap: "anywhere" }}>
            <T>{page.rNote}</T>
          </p>
          {page.rCode && <CodeBlock lang="R" code={page.rCode} />}
          {page.screen && page.rCode && (
            <ConsoleScreen key={page.screen} name={"r-" + page.screen} />
          )}
        </details>
      )}
      {page.gamm && (
        <Suspense fallback={<p role="status">試行ごとの予測を読み込んでいます…</p>}>
          <GammCurves key={page.gamm} initial={page.gamm} />
        </Suspense>
      )}
      {page.interaction && (
        <Suspense fallback={<p role="status">比較を読み込んでいます…</p>}>
          <InteractionReport view={page.interaction} />
        </Suspense>
      )}
      {page.glmmPredictions && (
        <Suspense fallback={<p role="status">予測図を読み込んでいます…</p>}>
          <GlmmPredictions />
        </Suspense>
      )}
      {page.typeBranches && (
        <Suspense fallback={<p role="status">返り値の型の図を読み込んでいます…</p>}>
          <TypeBranches />
        </Suspense>
      )}
      {page.dispatchDemo && (
        <Suspense fallback={<p role="status">メソッドの図を読み込んでいます…</p>}>
          <DispatchDemo />
        </Suspense>
      )}
      {page.loopTrace && (
        <Suspense fallback={<p role="status">試行の図を読み込んでいます…</p>}>
          <LoopTrace {...page.loopTrace} />
        </Suspense>
      )}
      {page.arrayCopy && (
        <Suspense fallback={<p role="status">配列の図を読み込んでいます…</p>}>
          <ArrayCopyDiagram {...page.arrayCopy} />
        </Suspense>
      )}
      {page.fig && (
        <figure
          className="my-4 min-w-0 overflow-hidden rounded-xl p-3"
          style={{ background: "#FAF8F4", border: "1px solid " + C.line }}
        >
          {page.fig.timeline ? (
            <Suspense fallback={image}>
              <EyeTime key={page.fig.timeline} timeline={page.fig.timeline}>{image}</EyeTime>
            </Suspense>
          ) : image}
          {page.fig.cap && (
            <figcaption className="mt-2 text-xs leading-5" style={{ color: C.sub }}>
              <T>{page.fig.cap}</T>
            </figcaption>
          )}
        </figure>
      )}
      {(page.a || []).map((s, i) => (
        <p key={i} className="mb-3 text-sm leading-7" style={{ color: C.body }}>
          <T>{s}</T>
        </p>
      ))}
      {page.scripts && (
        <div className="mb-4 flex flex-wrap gap-2">
          {page.scripts.map(({ label, filename, code }) => (
            <a key={filename} href={"data:text/plain;charset=utf-8," + encodeURIComponent(code)} download={filename}
              className="inline-flex min-h-11 items-center rounded-xl px-4 py-2 text-sm font-bold"
              style={{ background: C.purpleDeep, color: "#fff" }}>
              ↓ {label}の実習ファイルを保存
            </a>
          ))}
        </div>
      )}
      {page.readings && <Readings readings={page.readings} />}
      {page.relatedLesson && (
        <a className="inline-flex min-h-11 items-center text-sm font-bold underline" style={{ color: C.purpleDeep }}
          href={"#lesson/" + page.relatedLesson}>
          関連する補講へ　{LESSON_CATALOG.find((l) => l.id === page.relatedLesson)?.title} →
        </a>
      )}
      {page.reportGuide && (
        <a href="#study/report" className="my-2 inline-flex min-h-11 items-center text-sm font-bold underline" style={{ color: C.purpleDeep }}>
          実習へ　JuliaとQuartoでHTMLレポートを作る →
        </a>
      )}
    </>
  );
}

function clampStepIdx(step, length) {
  const raw = Number.isInteger(step) && step >= 1 ? step - 1 : 0;
  return Math.min(Math.max(0, raw), Math.max(0, length - 1));
}

function LessonView({
  lesson,
  activePath,
  step = 1,
  onStepChange,
  doneSet,
  firstSet,
  onAnswer,
  onHome,
  onNextLesson,
  hasNext,
  onCheat,
  onToolkit,
}) {
  // 番号なしレッスン(bridge/extra)は「LESSON null」にならないようセクション名を表示する(仕様4.4b)
  const sec = SECTIONS.find((s) => s.dir === lesson.section);
  const headLabel = lesson.num != null ? `LESSON ${lesson.num}` : (sec ? sec.title : "");
  const doneLabel = lesson.num != null ? `レッスン${lesson.num} 修了!` : `${lesson.title} 修了!`;
  const items = useMemo(() => buildLessonItems(lesson), [lesson]);
  const relatedRecipes = useMemo(
    () =>
      STARTER_RECIPES.filter(
        (r) => r.lessonId === lesson.id || (r.relatedLessonIds && r.relatedLessonIds.includes(lesson.id))
      ),
    [lesson.id]
  );
  const relatedRosetta = useMemo(
    () => ROSETTA_ITEMS.filter((item) => item.lessonId === lesson.id),
    [lesson.id]
  );

  const [idx, setIdx] = useState(() => clampStepIdx(step, items.length));
  const headingRef = useRef(null);

  useEffect(() => {
    const nextIdx = clampStepIdx(step, items.length);
    setIdx((cur) => (cur === nextIdx ? cur : nextIdx));
  }, [step, items.length]);

  const goStep = (nextIdx) => {
    const bounded = Math.min(Math.max(0, nextIdx), items.length - 1);
    setIdx(bounded);
    if (onStepChange) onStepChange(bounded + 1);
  };

  useEffect(() => {
    headingRef.current?.focus();
    window.scrollTo({ top: 0 });
  }, [idx]);

  const cur = items[idx];
  const afterOptional = items[idx + 1]?.p?.optional
    ? items.findIndex((item, i) => i > idx && !item.p?.optional)
    : -1;
  const pathIndex = Array.isArray(activePath.lessonIds) ? activePath.lessonIds.indexOf(lesson.id) : -1;
  const total = lesson.ex.length;
  const solvedCount = doneSet.size;
  const pct = Math.round((idx / (items.length - 1)) * 100);

  return (
    <div>
      <div className="mb-5">
        <h1 className="sr-only" tabIndex={-1}>{lesson.title}</h1>
        {pathIndex >= 0 && (
          <p className="mb-1 text-xs font-bold" style={{ color: C.purpleDeep }}>
            {activePath.label}　{pathIndex + 1} / {activePath.lessonIds.length} レッスン
          </p>
        )}
        <div className="mb-3 flex items-center justify-between">
          <button
            className="inline-flex min-h-11 items-center text-sm font-bold"
            style={{ color: C.purpleDeep }}
            onClick={onHome}
          >
            ← レッスン一覧
          </button>
          <span className="text-xs font-bold" style={{ color: C.sub, fontFamily: MONO }}>
            {idx + 1} / {items.length} ページ
          </span>
        </div>
        <div className="h-1 w-full overflow-hidden rounded-full" style={{ background: C.track }}>
          <div
            className="h-full rounded-full"
            style={{ width: pct + "%", background: C.purple, transition: "width 0.3s" }}
          />
        </div>
      </div>

      <div
        key={idx}
        className="rise rounded-2xl bg-white p-5 sm:p-7"
        style={{ border: "1px solid " + C.line, boxShadow: "0 1px 2px rgba(42,39,51,0.04)" }}
      >
        {cur.kind === "page" && (
          <div>
            <div className="mb-2 text-xs font-bold tracking-widest" style={{ color: C.purpleDeep, fontFamily: MONO }}>
              {pathIndex >= 0 ? lesson.title : headLabel}{cur.p.optional && "　発展（任意）"}
            </div>
            <h2 ref={headingRef} tabIndex={-1} className="mb-4 text-xl font-bold" style={{ color: C.ink }}>
              {cur.p.t}
            </h2>
            <PageBody page={cur.p} compareR={activePath.compareR} />
          </div>
        )}

        {cur.kind === "ex" && (
          <div>
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <h2
                ref={headingRef}
                tabIndex={-1}
                className="rounded-full px-3 py-1 text-xs font-bold"
                style={{ background: C.purpleSoft, color: C.purpleDeep }}
              >
                練習問題 {cur.i + 1} / {total}
              </h2>
              {doneSet.has(cur.i) && (
                <span className="text-xs font-bold" style={{ color: C.greenText }}>
                  クリア済み ✓
                </span>
              )}
            </div>
            {cur.e.k === "choice" ? (
              <ChoiceEx
                key={lesson.id + "-" + cur.i}
                ex={cur.e}
                seedKey={lesson.id + ":" + cur.i}
                solved={doneSet.has(cur.i)}
                onAnswer={(correct) => onAnswer(cur.i, correct)}
              />
            ) : cur.e.k === "tf" ? (
              <TfEx
                firstTry={firstSet.has(cur.i)}
                key={lesson.id + "-" + cur.i}
                ex={cur.e}
                solved={doneSet.has(cur.i)}
                onAnswer={(correct) => onAnswer(cur.i, correct)}
              />
            ) : (
              <FillEx
                filename={`repair-${lesson.id}-${cur.i + 1}.jl`}
                key={lesson.id + "-" + cur.i}
                ex={cur.e}
                solved={doneSet.has(cur.i)}
                onAnswer={(correct) => onAnswer(cur.i, correct)}
              />
            )}
            {cur.reviewPage && (
              <details className="mt-5 border-t pt-3" style={{ borderColor: C.line }}>
                <summary className="min-h-11 cursor-pointer text-sm font-bold leading-7" style={{ color: C.purpleDeep }}>
                  説明を読み直す: {cur.reviewPage.t}
                </summary>
                <div className="mt-3">
                  <PageBody page={cur.reviewPage} />
                </div>
              </details>
            )}
          </div>
        )}

        {cur.kind === "done" && (
          <div className="py-4 text-center">
            {solvedCount === total ? (
              <div className="pop">
                <div className="mb-4 flex justify-center">
                  <TriDots filled={3} size={14} />
                </div>
                <h2 ref={headingRef} tabIndex={-1} className="mb-2 text-2xl font-bold" style={{ color: C.ink }}>
                  {pathIndex >= 0 ? (
                    <>{lesson.title} <span className="whitespace-nowrap">修了!</span></>
                  ) : doneLabel}
                </h2>
                <p className="mb-6 text-sm" style={{ color: C.sub }}>
                  練習問題 {total} 問、すべてクリアしました。
                  {firstSet && firstSet.size > 0 && ` うち ${firstSet.size} 問は一発クリアです!`}
                </p>
                <section
                  className="mb-5 rounded-xl px-4 pt-4 text-left text-sm leading-7"
                  style={{ background: "#FAF8F4", color: C.body, overflowWrap: "anywhere" }}
                >
                  <h3 className="mb-1 font-bold" style={{ color: C.ink }}>自分の言葉で振り返る（任意）</h3>
                  <p><T>{lesson.reflection.question}</T></p>
                  <details>
                    <summary className="min-h-11 cursor-pointer py-2 font-bold" style={{ color: C.purpleDeep }}>
                      考え方を見る
                    </summary>
                    <p className="pb-4"><T>{lesson.reflection.answer}</T></p>
                  </details>
                </section>
                <div className="flex flex-col items-center gap-3">
                  {hasNext ? (
                    <Btn onClick={onNextLesson}>次のレッスンへすすむ</Btn>
                  ) : (
                    <Btn onClick={onCheat}>チートシートを見る</Btn>
                  )}
                  <Btn kind="quiet" onClick={onHome}>
                    レッスン一覧にもどる
                  </Btn>
                </div>
              </div>
            ) : (
              <div>
                <div className="mb-4 flex justify-center">
                  {/* クリア数を3点満点に比例配分する。旧実装は 2/3 クリアでも1点だった(監査A13) */}
                  <TriDots filled={Math.min(2, Math.floor((solvedCount / total) * 3))} size={14} />
                </div>
                <h2 ref={headingRef} tabIndex={-1} className="mb-2 text-xl font-bold" style={{ color: C.ink }}>
                  おつかれさまでした
                </h2>
                <p className="mb-5 text-sm" style={{ color: C.sub }}>
                  未クリアの練習問題が {total - solvedCount} 問あります。もう一度チャレンジしてみましょう。
                </p>
                <div className="mb-5 flex flex-col items-center gap-2">
                  {lesson.ex.map(
                    (e, i) =>
                      !doneSet.has(i) && (
                        <Btn key={i} kind="ghost" onClick={() => goStep(items.findIndex((item) => item.kind === "ex" && item.i === i))}>
                          練習問題 {i + 1} にもどる
                        </Btn>
                      )
                  )}
                </div>
                <Btn kind="quiet" onClick={onHome}>
                  レッスン一覧にもどる
                </Btn>
              </div>
            )}
            {(relatedRecipes.length > 0 || relatedRosetta.length > 0 || sec?.notebook) && (
              <div
                className="mt-6 rounded-xl p-4 text-left"
                style={{ background: "#FAF8F4", border: "1px solid " + C.line }}
              >
                <div className="mb-2 text-xs font-bold" style={{ color: C.ink }}>
                  この単元の実践ツール・手元演習
                </div>
                <div className="flex flex-wrap gap-2">
                  {lesson.id === "groupby-join" && (
                    <a href="#study/rt" className="inline-flex min-h-11 items-center rounded-xl bg-white px-3 py-2 text-xs font-bold underline"
                      style={{ color: C.purpleDeep }}>
                      反応時間の研究実習で結果を報告する →
                    </a>
                  )}
                  {onToolkit &&
                    relatedRecipes.map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => onToolkit("", "recipes", r.id)}
                        className="inline-flex min-h-11 min-w-0 items-center rounded-xl px-3 py-2 text-left text-xs font-bold"
                        style={{ background: C.purpleSoft, color: C.purpleDeep, overflowWrap: "anywhere" }}
                      >
                        スターターレシピ: {r.filename} →
                      </button>
                    ))}
                  {onToolkit && relatedRosetta.length > 0 && (
                    <button
                      type="button"
                      onClick={() => onToolkit(lesson.title, "rosetta")}
                      className="inline-flex min-h-11 min-w-0 items-center rounded-xl px-3 py-2 text-left text-xs font-bold"
                      style={{
                        background: "#FFFFFF",
                        color: C.purpleDeep,
                        border: "1px solid " + C.line,
                        overflowWrap: "anywhere",
                      }}
                    >
                      R・Python逆引き対訳 ({relatedRosetta.length}件) →
                    </button>
                  )}
                  {sec?.notebook && (
                    <a
                      href={import.meta.env.BASE_URL + "notebooks/" + sec.notebook}
                      download
                      className="inline-flex min-h-11 min-w-0 items-center rounded-xl px-3 py-2 text-xs font-bold underline"
                      style={{
                        background: "#FFFFFF",
                        color: C.purpleDeep,
                        border: "1px solid " + C.line,
                        overflowWrap: "anywhere",
                      }}
                    >
                      Pluto演習ノート ({sec.notebook}) ↓
                    </a>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
        <Btn kind="quiet" onClick={() => goStep(idx - 1)} disabled={idx === 0}>
          ← 前へ
        </Btn>
        {items[afterOptional]?.kind === "ex" && (
          <Btn kind="quiet" onClick={() => goStep(afterOptional)}>
            発展をとばして練習問題へ
          </Btn>
        )}
        {cur.kind !== "done" && (
          <Btn onClick={() => goStep(idx + 1)}>
            {items[idx + 1] && items[idx + 1].kind === "done" ? "まとめへ" : "次へ →"}
          </Btn>
        )}
      </div>
    </div>
  );
}

/* ============================================================
   ホーム画面
   ============================================================ */

function Home({ lessons, studyStep, progress, activePath, setActivePath, onOpen, onCheat, onToolkit, onReset }) {
  const [query, setQuery] = useState("");
  const searchRef = useRef(null);
  const hasQuery = query.trim().length > 0;
  const pathLessons = useMemo(
    () => filterLessonsByPath(lessons, activePath, progress.done),
    [lessons, activePath, progress.done]
  );
  const visibleLessons = useMemo(
    () => filterLessons(pathLessons, SECTIONS, query),
    [pathLessons, query]
  );
  const matchedCheats = useMemo(
    () => (hasQuery ? filterCheats(CHEATS, "すべて", query) : []),
    [hasQuery, query]
  );
  const matchedCheatRows = useMemo(() => countCheatRows(matchedCheats), [matchedCheats]);
  const matchedRosetta = useMemo(
    () => (hasQuery ? filterRosetta(ROSETTA_ITEMS, "すべて", query) : []),
    [hasQuery, query]
  );

  const inCourse = Array.isArray(activePath.lessonIds);
  const progressLessons = inCourse ? pathLessons : lessons;
  const totalEx = progressLessons.reduce((s, l) => s + l.exCount, 0);
  const doneEx = progressLessons.reduce((s, l) => s + (progress.done[l.id] || []).length, 0);
  const numberedLessons = lessons.filter((l) => l.num != null).length;
  const supplementalLessons = lessons.filter((l) => l.section === "extra").length;
  const bridgeLessons = lessons.filter((l) => l.section === "bridge").length;
  const intermediateLessons = lessons.filter((l) => l.section === "intermediate").length;
  const advancedCompLessons = lessons.filter((l) => l.section === "advanced-comp").length;
  const allDone = doneEx === totalEx;
  const rCourse = LEARNING_PATHS.find((path) => path.id === "r-first");
  const nextPath = LEARNING_PATHS.find((path) => path.id === activePath.nextPath);
  const courseHeading = useRef(null);
  const focusCourse = useRef(false);
  const openCourse = (path) => {
    focusCourse.current = true;
    setActivePath(path);
  };
  // コースへの案内から移動したときだけ説明の先頭へ。絞り込みボタンでは位置を保つ。
  useEffect(() => {
    if (!focusCourse.current || !courseHeading.current) return;
    focusCourse.current = false;
    courseHeading.current.focus({ preventScroll: true });
    courseHeading.current.scrollIntoView({ block: "center" });
  }, [activePath.id]);
  const firstIncomplete = pathLessons.find((l) => (progress.done[l.id] || []).length < l.exCount);
  const pct = Math.round((doneEx / totalEx) * 100);
  const dotsFilled = allDone ? 3 : Math.floor((doneEx / totalEx) * 3);

  return (
    <div className="rise">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 pt-1">
        <TriDots filled={dotsFilled} size={13} />
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          {onToolkit && (
            <>
              <button
                className="inline-flex min-h-11 items-center text-xs font-bold underline"
                style={{ color: C.purpleDeep }}
                onClick={() => onToolkit("", "why")}
              >
                なぜJulia？
              </button>
              <button
                className="inline-flex min-h-11 items-center text-xs font-bold underline"
                style={{ color: C.purpleDeep }}
                onClick={() => onToolkit("", "rosetta")}
              >
                逆引き・レシピ
              </button>
            </>
          )}
          <button
            className="inline-flex min-h-11 items-center text-xs font-bold underline"
            style={{ color: C.purpleDeep }}
            onClick={() => onCheat()}
          >
            チートシート
          </button>
        </div>
      </div>

      <h1 tabIndex={-1} className="mb-1.5 text-3xl font-bold tracking-tight" style={{ color: C.ink }}>
        はじめてのJulia
      </h1>
      <p className="mb-2 text-sm leading-6" style={{ color: C.body }}>
        画面のコードを読んで結果を予想し、練習問題で確かめましょう。読むだけならインストールは不要です。自分のPCで試す手順は「Juliaを手元に入れる」で学べます。
      </p>
      {activePath.id === "all" && (
        <button
          className="mb-3 min-h-11 text-left text-sm font-bold underline"
          style={{ color: C.purpleDeep }}
          onClick={() => openCourse(rCourse)}
        >
          Rを使ったことがある方へ　集計までの{rCourse.lessonIds.length}レッスン →
        </button>
      )}
      {inCourse && (
        <div className="mb-3 rounded-xl p-3 text-sm leading-6" style={{ background: C.purpleSoft, color: C.purpleDeep }}>
          <h2 ref={courseHeading} tabIndex={-1} className="font-bold">{activePath.label}</h2>
          <p>{activePath.desc}</p>
          <button className="min-h-11 text-xs font-bold underline" onClick={() => setActivePath(LEARNING_PATHS[0])}>
            コース選択を解除
          </button>
        </div>
      )}
      {!inCourse && (
        <p className="mb-4 text-xs leading-6" style={{ color: C.sub }}>
          番号付き全{numberedLessons}レッスン
          {supplementalLessons > 0 && `＋補講${supplementalLessons}本`}
          {bridgeLessons > 0 && `＋R・Stan・Python連携${bridgeLessons}本`}
          {intermediateLessons > 0 && `＋中級編${intermediateLessons}本`}
          {advancedCompLessons > 0 && `＋上級編${advancedCompLessons}本`}。
        </p>
      )}

      <div className="mb-6 rounded-2xl bg-white p-5" style={{ border: "1px solid " + C.line }}>
        <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
          <span className="text-sm font-bold" style={{ color: C.ink }}>
            {inCourse ? "コースの進みぐあい" : "学習の進みぐあい"}
          </span>
          <span className="text-xs font-bold" style={{ color: C.sub, fontFamily: MONO }}>
            {doneEx} / {totalEx} 問
          </span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full" style={{ background: C.track }}>
          <div
            className="h-full rounded-full"
            style={{ width: pct + "%", background: C.purple, transition: "width 0.4s" }}
          />
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs" style={{ color: C.faint }}>
            再読み込みで進みぐあいがリセットされます
          </span>
          {firstIncomplete && (
            <Btn onClick={() => onOpen(firstIncomplete.id)} className="px-4 py-2">
              {doneEx > 0 ? "つづきから" : activePath.id === "all" ? "レッスン1をはじめる" : "コースをはじめる"}
            </Btn>
          )}
        </div>
      </div>

      {allDone && (
        <div
          className="pop mb-6 rounded-2xl p-5 text-center"
          style={{ background: C.purpleSoft, border: "1px solid #DCC9E8" }}
        >
          <div className="mb-2 flex justify-center">
            <TriDots filled={3} size={14} />
          </div>
          <p className="text-base font-bold" style={{ color: C.purpleDeep }}>
            {inCourse ? `「${activePath.label}」を修了しました！` : "全レッスン修了、おめでとうございます!"}
          </p>
          <p className="mt-1 text-xs leading-5" style={{ color: "#5A3B6E" }}>
            {activePath.id === "r-first"
              ? "条件別の平均を求め、参加者情報を結合しました。続きでは、1人1行の表を作り、データを図にしてから統計解析へ進みます。"
              : activePath.id === "r-stats"
                ? "回帰式から平均の差を読めるようになりました。続きでは、同じ人が何度も答えたデータを扱います。"
                : "次はチートシートを片手に、手元のJuliaで試してみましょう。"}
          </p>
          {nextPath && (
            <button
              className="mt-2 min-h-11 text-sm font-bold underline"
              style={{ color: C.purpleDeep }}
              onClick={() => openCourse(nextPath)}
            >
              次のコースへ　{nextPath.label}
            </button>
          )}
        </div>
      )}

      {(activePath.id === "all" || activePath.compareR || studyStep > 0) && (
        <div className="mb-6 grid gap-3 text-sm leading-6 sm:grid-cols-2">
          <a href="#study/rt" className="rounded-2xl border bg-white p-4" style={{ borderColor: C.line, color: C.body }}>
            <span className="mb-1 block font-bold" style={{ color: C.purpleDeep }}>
              反応時間の研究実習　{studyStep > 0 ? "続きから" : "全5ステップ"} →
            </span>
            文字とインクの色が違うと、反応は遅くなる？　ブラウザで3人のデータを集計し、報告を書きます。
          </a>
          <a href="#study/report" className="rounded-2xl border bg-white p-4" style={{ borderColor: C.line, color: C.body }}>
            <span className="mb-1 block font-bold" style={{ color: C.purpleDeep }}>
              JuliaとQuartoでHTMLレポートを作る →
            </span>
            完成例を読み、手元でパッケージを準備します。集計条件を変えて本文・表・図を一緒に更新しましょう。
          </a>
        </div>
      )}

      <div
        role="search"
        aria-label="教材と関数を検索"
        className="mb-6 rounded-2xl bg-white p-4"
        style={{ border: "1px solid " + C.line }}
      >
        <label htmlFor="home-search" className="mb-1.5 block text-xs font-bold" style={{ color: C.ink }}>
          教材・関数名・統計用語で探す
        </label>
        <div className="flex flex-wrap items-center gap-2">
          <input
            id="home-search"
            ref={searchRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="例: CSV, @views, pivot_longer, np.where, HMC…"
            className="min-h-11 w-full min-w-0 rounded-xl px-3 py-2 text-sm sm:w-auto sm:flex-1"
            style={{ background: C.paper, border: "1.5px solid " + C.line, color: C.ink }}
          />
          {!hasQuery && (
            <button type="button" onClick={() => { setQuery("コード修正"); searchRef.current?.focus(); }}
              className="inline-flex min-h-11 items-center rounded-xl px-3 text-xs font-bold"
              style={{ background: C.purpleSoft, color: C.purpleDeep }}>
              コード修正の問題を探す
            </button>
          )}
          {hasQuery && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                searchRef.current?.focus();
              }}
              className="inline-flex min-h-11 shrink-0 items-center rounded-xl px-3 py-2 text-xs font-bold"
              style={{ background: C.purpleSoft, color: C.purpleDeep }}
            >
              クリア
            </button>
          )}
        </div>
        {hasQuery && (
          <div
            role="status"
            aria-live="polite"
            className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
            style={{ color: C.sub }}
          >
            <span>
              レッスン {visibleLessons.length} 件・チートシート {matchedCheatRows} 件が一致
              {matchedRosetta.length > 0 && `（逆引き対訳 ${matchedRosetta.length} 件）`}
            </span>
            <div className="flex flex-wrap items-center gap-3">
              {onToolkit && matchedRosetta.length > 0 && (
                <button
                  type="button"
                  onClick={() => onToolkit(query, "rosetta")}
                  className="inline-flex min-h-11 items-center font-bold underline"
                  style={{ color: C.purpleDeep }}
                >
                  逆引き対訳で開く →
                </button>
              )}
              {matchedCheatRows > 0 && (
                <button
                  type="button"
                  onClick={() => onCheat(query)}
                  className="inline-flex min-h-11 items-center font-bold underline"
                  style={{ color: C.purpleDeep }}
                >
                  チートシートで開く →
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      <div
        role="group"
        aria-label="目的別コース・進捗絞り込み"
        className="mb-6 rounded-2xl bg-white p-4"
        style={{ border: "1px solid " + C.line }}
      >
        <div className="mb-2 text-xs font-bold" style={{ color: C.ink }}>
          目的別コース・進捗で絞り込む
        </div>
        <div className="flex flex-wrap gap-2">
          {LEARNING_PATHS.map((p) => {
            const active = p.id === activePath.id;
            const count =
              p.id === "all"
                ? lessons.length
                : p.lessonIds === "incomplete"
                  ? lessons.filter((l) => (progress.done[l.id] || []).length < l.exCount).length
                  : p.lessonIds.length;
            return (
              <button
                key={p.id}
                type="button"
                aria-pressed={active}
                onClick={() => setActivePath(p)}
                className="inline-flex min-h-11 min-w-0 items-center rounded-xl px-3 py-1.5 text-left text-xs font-bold"
                style={
                  active
                    ? {
                        background: C.purpleDeep,
                        color: "#FFFFFF",
                        border: "1.5px solid " + C.purpleDeep,
                        overflowWrap: "anywhere",
                      }
                    : {
                        background: C.paper,
                        color: C.body,
                        border: "1.5px solid " + C.line,
                        overflowWrap: "anywhere",
                      }
                }
              >
                {p.label} ({count})
              </button>
            );
          })}
        </div>
        {activePath.id !== "all" && (
          <div
            className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl p-3 text-xs leading-5"
            style={{ background: C.purpleSoft, color: C.purpleDeep }}
          >
            <span className="min-w-0 flex-1" style={{ overflowWrap: "anywhere" }}>
              <strong className="font-bold">{activePath.label}</strong> {activePath.id === "incomplete" && activePath.desc}
              {inCourse && (
                <span className="ml-1 font-bold" style={{ fontFamily: MONO }}>
                  （{pathLessons.filter((l) => (progress.done[l.id] || []).length === l.exCount).length} /{" "}
                  {pathLessons.length} 修了）
                </span>
              )}
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {firstIncomplete && (
                <button
                  type="button"
                  onClick={() => onOpen(firstIncomplete.id)}
                  className="inline-flex min-h-11 items-center rounded-xl px-3 py-1.5 text-xs font-bold"
                  style={{ background: C.purpleDeep, color: "#FFFFFF", overflowWrap: "anywhere" }}
                >
                  このコースを進める →
                </button>
              )}
              <button
                type="button"
                onClick={() => setActivePath(LEARNING_PATHS[0])}
                className="inline-flex min-h-11 items-center rounded-xl px-3 py-1.5 text-xs font-bold underline"
                style={{ color: C.purpleDeep }}
              >
                すべて表示
              </button>
            </div>
          </div>
        )}
      </div>

      {(hasQuery || activePath.id !== "all") && visibleLessons.length === 0 ? (
        <div
          className="rounded-2xl bg-white p-5 text-sm leading-6"
          style={{ border: "1px solid " + C.line, color: C.sub }}
        >
          <p className="font-bold" style={{ color: C.ink }}>
            {hasQuery
              ? `「${query.trim()}」に一致するレッスンは見つかりませんでした。`
              : "条件に一致するレッスンはありません。"}
          </p>
          <p className="mt-1 text-xs">
            {matchedRosetta.length > 0 || matchedCheatRows > 0
              ? `R・Python逆引き対訳に ${matchedRosetta.length} 件、チートシートに ${matchedCheatRows} 件の一致があります。`
              : "別の関数名（例: CSV, GLM, pivot_longer, np.where, @views）やコース絞り込みで試してみてください。"}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {onToolkit && matchedRosetta.length > 0 && (
              <button
                type="button"
                onClick={() => onToolkit(query, "rosetta")}
                className="inline-flex min-h-11 items-center rounded-xl px-3.5 py-2 text-xs font-bold"
                style={{ background: C.purpleDeep, color: "#FFFFFF" }}
              >
                逆引き対訳の一致を見る ({matchedRosetta.length}件)
              </button>
            )}
            {matchedCheatRows > 0 && (
              <button
                type="button"
                onClick={() => onCheat(query)}
                className="inline-flex min-h-11 items-center rounded-xl px-3.5 py-2 text-xs font-bold"
                style={
                  matchedRosetta.length > 0
                    ? { background: C.purpleSoft, color: C.purpleDeep }
                    : { background: C.purpleDeep, color: "#FFFFFF" }
                }
              >
                チートシートの一致を見る ({matchedCheatRows}件)
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setActivePath(LEARNING_PATHS[0]);
                searchRef.current?.focus();
              }}
              className="inline-flex min-h-11 items-center rounded-xl px-3.5 py-2 text-xs font-bold"
              style={{ background: C.purpleSoft, color: C.purpleDeep }}
            >
              検索をクリア
            </button>
          </div>
        </div>
      ) : (
      <div className="flex flex-col gap-7">
        {SECTIONS.map((sec) => {
          // レッスンが0本のセクションは表示しない(仕様4.3。移行直後は基礎編のみが並ぶ)
          const ls = visibleLessons.filter((l) => l.section === sec.dir);
          if (ls.length === 0) return null;
          return (
            <div key={sec.dir}>
              <div className="mb-2.5 flex flex-wrap items-baseline gap-2">
                <span
                  className="h-2.5 w-2.5 shrink-0 self-center rounded-full"
                  style={{ background: sec.color }}
                  aria-hidden="true"
                />
                <h2 className="text-sm font-bold" style={{ color: C.ink }}>
                  {sec.title}
                </h2>
                <span className="order-last w-full text-xs sm:order-none sm:min-w-0 sm:flex-1" style={{ color: C.sub }}>
                  {sec.sub}
                </span>
                {sec.notebook && (
                  <a
                    className="inline-flex min-h-11 shrink-0 items-center text-xs font-bold underline"
                    style={{ color: C.purpleDeep }}
                    href={import.meta.env.BASE_URL + "notebooks/" + sec.notebook}
                    aria-label={`${sec.title}の演習ノート ↓`}
                    download
                  >
                    演習ノート ↓
                  </a>
                )}
              </div>
              <div className="flex flex-col gap-3">
                {ls.map((l) => {
                  const got = (progress.done[l.id] || []).length;
                  const all = got === l.exCount;
                  // 番号なしトラックは mark+セクション内連番(例: R1, 補1)を表示する(仕様4.4b)
                  const badge = l.num != null ? String(l.num).padStart(2, "0") : (sec.mark || "") + l.numInSection;
                  if (query.includes("コード修正") && l.repairSteps) {
                    return (
                      <div key={l.id} className="flex flex-wrap items-center gap-x-4 rounded-2xl bg-white px-4 py-2"
                        style={{ border: "1px solid " + C.line }}>
                        <button type="button" onClick={() => onOpen(l.id)}
                          className="min-h-11 grow text-left text-sm font-bold" style={{ color: C.ink }}>
                          {l.title}
                        </button>
                        {l.repairSteps.map((step, i) => (
                          <a key={step} href={formatHashRoute({ name: "lesson", id: l.id, step })}
                            aria-label={`${l.title}のコード修正 ${i + 1}`}
                            className="inline-flex min-h-11 items-center text-sm font-bold underline" style={{ color: C.purpleDeep }}>
                            コード修正{l.repairSteps.length > 1 ? " " + (i + 1) : ""}へ →
                          </a>
                        ))}
                      </div>
                    );
                  }
                  return (
                    <button
                      key={l.id}
                      onClick={() => onOpen(l.id)}
                      className="flex flex-wrap items-center gap-3 rounded-2xl bg-white p-4 text-left transition-shadow hover:shadow-md"
                      style={{ border: "1px solid " + (all ? "#BFE3B4" : C.line) }}
                    >
                      <span
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-bold"
                        style={
                          all
                            ? { background: C.greenSoft, color: C.greenText }
                            : { background: C.purpleSoft, color: C.purpleDeep, fontFamily: MONO }
                        }
                      >
                        {all ? "✓" : badge}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-bold" style={{ color: C.ink }}>
                          {l.title}
                        </span>
                        <span className="block text-xs" style={{ color: C.sub }}>
                          {l.tag}
                        </span>
                      </span>
                      <span
                        className="shrink-0 text-xs font-bold"
                        style={{ color: all ? C.greenText : got > 0 ? C.purpleDeep : C.faint, fontFamily: MONO }}
                      >
                        {all ? "修了" : got + " / " + l.exCount}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
      )}

      <div className="mt-8 flex flex-col items-center gap-2 pb-6 text-center">
        <p className="text-xs" style={{ color: C.faint }}>
          ページを再読み込みすると、進みぐあいはリセットされます。
        </p>
        <a
          className="inline-flex min-h-11 items-center text-xs font-bold underline"
          style={{ color: C.purpleDeep }}
          href={import.meta.env.BASE_URL + "roadmap.html"}
        >
          この先の学習ロードマップを見る
        </a>
        <ResetButton onReset={onReset} />
      </div>
    </div>
  );
}

/* ============================================================
   サイドパネル(レッスンの目次)
   lg以上の画面幅でのみ表示する。モバイルはホーム画面が目次を兼ねる
   ============================================================ */

function Sidebar({ lessons, progress, currentId, viewName, onOpen, onCheat, onToolkit, onHome }) {
  return (
    <nav
      aria-label="レッスンの目次"
      className="hidden w-60 shrink-0 lg:block"
      style={{
        position: "sticky",
        top: 24,
        alignSelf: "flex-start",
        maxHeight: "calc(100vh - 48px)",
        overflowY: "auto",
      }}
    >
      <button
        onClick={onHome}
        className="mb-4 inline-flex min-h-11 items-center gap-2 text-sm font-bold"
        style={{ color: viewName === "home" ? C.purpleDeep : C.ink }}
        aria-current={viewName === "home" ? "page" : undefined}
      >
        <TriDots filled={3} size={8} />
        はじめてのJulia
      </button>

      <div className="flex flex-col gap-4 pb-4">
        {SECTIONS.map((sec) => {
          const ls = lessons.filter((l) => l.section === sec.dir);
          if (ls.length === 0) return null;
          return (
            <div key={sec.dir}>
              <div className="mb-1 flex items-center gap-1.5">
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ background: sec.color }}
                  aria-hidden="true"
                />
                <span className="text-xs font-bold" style={{ color: C.sub }}>
                  {sec.title}
                </span>
              </div>
              <div className="flex flex-col">
                {ls.map((l) => {
                  const got = (progress.done[l.id] || []).length;
                  const all = got === l.exCount;
                  const current = viewName === "lesson" && l.id === currentId;
                  const badge = l.num != null ? String(l.num).padStart(2, "0") : (sec.mark || "") + l.numInSection;
                  return (
                    <button
                      key={l.id}
                      onClick={() => onOpen(l.id)}
                      aria-current={current ? "page" : undefined}
                      className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs"
                      style={
                        current
                          ? { background: C.purpleSoft, color: C.purpleDeep, fontWeight: 700 }
                          : { color: C.body }
                      }
                    >
                      <span className="w-6 shrink-0 text-right" style={{ fontFamily: MONO, color: current ? C.purpleDeep : C.faint }}>
                        {badge}
                      </span>
                      <span className="min-w-0 flex-1 truncate">{l.title}</span>
                      {all && (
                        <span aria-label="修了" style={{ color: C.greenText }}>
                          ✓
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex flex-col border-t pt-3" style={{ borderColor: C.line }}>
        {onToolkit && (
          <>
            <button
              onClick={() => onToolkit("", "why")}
              className="inline-flex min-h-11 items-center rounded-lg px-2 text-xs font-bold"
              style={{ color: C.purpleDeep }}
            >
              なぜJulia？（図解）
            </button>
            <button
              onClick={() => onToolkit("", "rosetta")}
              aria-current={viewName === "toolkit" ? "page" : undefined}
              className="inline-flex min-h-11 items-center rounded-lg px-2 text-xs font-bold"
              style={viewName === "toolkit" ? { background: C.purpleSoft, color: C.purpleDeep } : { color: C.purpleDeep }}
            >
              逆引き・レシピ
            </button>
          </>
        )}
        <button
          onClick={() => onCheat()}
          aria-current={viewName === "cheat" ? "page" : undefined}
          className="inline-flex min-h-11 items-center rounded-lg px-2 text-xs font-bold"
          style={viewName === "cheat" ? { background: C.purpleSoft, color: C.purpleDeep } : { color: C.purpleDeep }}
        >
          チートシート
        </button>
        <a
          href={import.meta.env.BASE_URL + "roadmap.html"}
          className="inline-flex min-h-11 items-center rounded-lg px-2 text-xs font-bold"
          style={{ color: C.purpleDeep }}
        >
          学習ロードマップ
        </a>
      </div>
    </nav>
  );
}

/* ============================================================
   チートシート画面
   ============================================================ */

function CheatSheet({ onHome, onToolkit, initialQuery = "" }) {
  const [group, setGroup] = useState("すべて");
  const [query, setQuery] = useState(initialQuery);
  const searchRef = useRef(null);

  useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery]);

  const hasQuery = query.trim().length > 0;
  const visibleCheats = useMemo(() => filterCheats(CHEATS, group, query), [group, query]);
  const visibleRowCount = useMemo(() => countCheatRows(visibleCheats), [visibleCheats]);

  return (
    <div className="rise">
      <div className="mb-5 flex items-center justify-between">
        <button
          className="inline-flex min-h-11 items-center text-sm font-bold"
          style={{ color: C.purpleDeep }}
          onClick={onHome}
        >
          ← もどる
        </button>
        <TriDots filled={3} size={10} />
      </div>
      <h1 tabIndex={-1} className="mb-1 text-2xl font-bold tracking-tight" style={{ color: C.ink }}>
        Julia チートシート
      </h1>
      <p className="mb-4 text-sm" style={{ color: C.sub }}>
        基礎文法から表操作・確率分布・統計モデリングまで、レッスンで学んだ書き方の早見表です。
        {onToolkit && (
          <>
            {" "}
            <button
              type="button"
              onClick={() => onToolkit(query, "rosetta")}
              className="inline-flex min-h-11 items-center font-bold underline"
              style={{ color: C.purpleDeep }}
            >
              R・Python逆引き対訳とスターターレシピはこちら →
            </button>
          </>
        )}
      </p>
      <div role="search" aria-label="チートシート検索" className="mb-3">
        <label htmlFor="cheat-search" className="mb-1.5 block text-xs font-bold" style={{ color: C.ink }}>
          関数名・書き方で絞り込み
        </label>
        <div className="flex flex-wrap items-center gap-2">
          <input
            id="cheat-search"
            ref={searchRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="例: groupby, @views, logpdf, MixedModel…"
            className="min-h-11 w-full min-w-0 rounded-xl bg-white px-3 py-2 text-sm sm:w-auto sm:flex-1"
            style={{ border: "1.5px solid " + C.line, color: C.ink }}
          />
          {hasQuery && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                searchRef.current?.focus();
              }}
              className="inline-flex min-h-11 shrink-0 items-center rounded-xl px-3 py-2 text-xs font-bold"
              style={{ background: C.purpleSoft, color: C.purpleDeep }}
            >
              クリア
            </button>
          )}
        </div>
        {hasQuery && (
          <p role="status" aria-live="polite" className="mt-2 text-xs" style={{ color: C.sub }}>
            {visibleCheats.length} カード・{visibleRowCount} 行が一致
          </p>
        )}
      </div>
      <div className="mb-5 flex flex-wrap gap-2" role="group" aria-label="カテゴリ絞り込み">
        {CHEAT_GROUPS.map((g) => {
          const active = group === g;
          return (
            <button
              key={g}
              type="button"
              aria-pressed={active}
              onClick={() => setGroup(g)}
              className="inline-flex min-h-11 items-center rounded-full px-3.5 py-1.5 text-xs font-bold"
              style={
                active
                  ? { background: C.purpleDeep, color: "#FFFFFF", border: "1.5px solid " + C.purpleDeep }
                  : { background: "#FFFFFF", color: C.body, border: "1.5px solid " + C.line }
              }
            >
              {g}
            </button>
          );
        })}
      </div>
      {visibleCheats.length === 0 ? (
        <div
          className="rounded-2xl bg-white p-5 text-sm leading-6"
          style={{ border: "1px solid " + C.line, color: C.sub }}
        >
          <p className="font-bold" style={{ color: C.ink }}>
            条件に一致する項目が見つかりませんでした。
          </p>
          <button
            type="button"
            onClick={() => {
              setGroup("すべて");
              setQuery("");
              searchRef.current?.focus();
            }}
            className="mt-3 inline-flex min-h-11 items-center rounded-xl px-3.5 py-2 text-xs font-bold"
            style={{ background: C.purpleSoft, color: C.purpleDeep }}
          >
            カテゴリと検索をリセット
          </button>
        </div>
      ) : (
      <div className="grid gap-4 sm:grid-cols-2">
        {visibleCheats.map((sec) => (
          <div key={sec.title} className="min-w-0 rounded-2xl bg-white p-4" style={{ border: "1px solid " + C.line }}>
            <h2 className="mb-3 text-sm font-bold" style={{ color: C.purple }}>
              {sec.title}
            </h2>
            <div className="flex flex-col gap-2.5">
              {sec.rows.map((r, j) => (
                <div key={j} className="flex flex-wrap items-start justify-between gap-2">
                  <code
                    className="max-w-full rounded px-1.5 py-0.5 text-xs leading-5"
                    style={{ background: "#F5F2EC", color: "#5A4470", fontFamily: MONO, overflowWrap: "anywhere" }}
                  >
                    {r[0]}
                  </code>
                  <span
                    className="min-w-0 pt-0.5 text-right text-xs leading-5"
                    style={{ color: C.sub, overflowWrap: "anywhere" }}
                  >
                    {r[1]}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      )}
      <div
        className="mt-5 rounded-2xl p-4 text-sm leading-6"
        style={{ background: C.purpleSoft, border: "1px solid #DCC9E8", color: "#5A3B6E" }}
      >
        <span className="font-bold">次のステップ:</span>
        公式サイト julialang.org から juliaup で導入 → ホーム各章の「演習ノート ↓」を Pluto.jl で開いて実行 → 専用 Project.toml 環境で手元の研究データへ応用しましょう。
      </div>
      <div className="h-8" />
    </div>
  );
}

/* ============================================================
   「なぜJulia？」対話プロットコンポーネント
   ============================================================ */

function WhyJuliaInteractivePanel({ onOpen }) {
  const [workloadId, setWorkloadId] = useState("sequential");
  const [scaleIdx, setScaleIdx] = useState(2); // 既定: 大規模 (2万)
  const [runs, setRuns] = useState(8);

  const sim = useMemo(
    () => computeWhyJuliaSeries(workloadId, scaleIdx, runs),
    [workloadId, scaleIdx, runs]
  );

  // SVGプロット座標系 (680 x 285)
  const x0 = 66;
  const y0 = 32;
  const pw = 588;
  const ph = 198;
  const rawMaxY = Math.max(sim.finalDynamicSec, sim.finalRestartSec, sim.finalReviseSec, 2.0);
  const yMax = Math.ceil(rawMaxY * 1.12);
  const yTicks = [0, Number((yMax * 0.5).toFixed(1)), yMax];

  const toX = (k) => (sim.runs === 1 ? x0 + pw / 2 : x0 + ((k - 1) / (sim.runs - 1)) * pw);
  const toY = (v) => y0 + ph - (Math.min(Math.max(0, v), yMax) / yMax) * ph;

  const dynPoints = sim.points.map((p) => `${toX(p.k).toFixed(1)},${toY(p.dynamicCum).toFixed(1)}`).join(" ");
  const resPoints = sim.points.map((p) => `${toX(p.k).toFixed(1)},${toY(p.juliaRestartCum).toFixed(1)}`).join(" ");
  const revPoints = sim.points.map((p) => `${toX(p.k).toFixed(1)},${toY(p.juliaReviseCum).toFixed(1)}`).join(" ");

  const memMax = Math.max(sim.unfusedKiB, sim.fusedKiB, 1);
  const unfusedPct = Math.min(100, Math.round((sim.unfusedKiB / memMax) * 100));
  const fusedPct = sim.fusedKiB === 0 ? 0 : Math.min(100, Math.round((sim.fusedKiB / memMax) * 100));

  return (
    <div className="flex flex-col gap-5">
      <div
        className="min-w-0 rounded-2xl bg-white p-4 sm:p-5"
        style={{ border: "1px solid " + C.line }}
      >
        <h2 className="mb-1 text-base font-bold" style={{ color: C.ink }}>
          対話プロット：処理の種類と反復回数で変わる「所要時間」と「メモリ割当」
        </h2>
        <p className="mb-3 text-xs leading-6" style={{ color: C.sub }}>
          ここで示す秒数とメモリ割当量は、説明用に仮定した値です。実際の性能はコードや計算環境で変わります。規模や反復回数を変えて、初回のコンパイル時間が合計にどれだけ響くか試してみましょう。
        </p>

        <div className="mb-4 flex flex-col gap-2" role="group" aria-label="計算タスクの種類">
          {WHY_JULIA_WORKLOADS.map((w) => {
            const active = w.id === workloadId;
            return (
              <button
                key={w.id}
                type="button"
                aria-pressed={active}
                onClick={() => setWorkloadId(w.id)}
                className="flex min-h-11 min-w-0 items-center rounded-xl px-3.5 py-2 text-left text-xs font-bold"
                style={
                  active
                    ? { background: C.purpleDeep, color: "#FFFFFF", border: "1.5px solid " + C.purpleDeep }
                    : { background: "#FAF8F4", color: C.ink, border: "1.5px solid " + C.line }
                }
              >
                <span className="min-w-0" style={{ overflowWrap: "anywhere" }}>
                  {w.label}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mb-4 grid gap-3 sm:grid-cols-2">
          <div className="min-w-0 rounded-xl p-3" style={{ background: "#F8F6F1", border: "1px solid " + C.line }}>
            <label htmlFor="why-scale-slider" className="mb-1 block text-xs font-bold" style={{ color: C.ink }}>
              データ・反復の規模: <span style={{ color: C.purpleDeep }}>{sim.scale.label}</span>
            </label>
            <input
              id="why-scale-slider"
              type="range"
              min={0}
              max={WHY_JULIA_SCALES.length - 1}
              step={1}
              value={scaleIdx}
              onChange={(e) => setScaleIdx(Number(e.target.value))}
              className="min-h-11 w-full accent-purple-700"
            />
          </div>

          <div className="min-w-0 rounded-xl p-3" style={{ background: "#F8F6F1", border: "1px solid " + C.line }}>
            <label htmlFor="why-runs-slider" className="mb-1 block text-xs font-bold" style={{ color: C.ink }}>
              関数を修正して試す回数 K: <span style={{ color: C.purpleDeep, fontFamily: MONO }}>{sim.runs} 回</span>
            </label>
            <input
              id="why-runs-slider"
              type="range"
              min={1}
              max={12}
              step={1}
              value={runs}
              onChange={(e) => setRuns(Number(e.target.value))}
              className="min-h-11 w-full accent-purple-700"
            />
          </div>
        </div>

        <figure
          className="min-w-0 overflow-hidden rounded-xl p-2 sm:p-3"
          style={{ background: "#FAF8F4", border: "1px solid " + C.line }}
        >
          <svg
            viewBox="0 0 680 285"
            role="img"
            aria-label={`${sim.workload.shortLabel}における試行回数1から${sim.runs}回までの累積待ち時間比較プロット（仮定値）`}
            className="mx-auto block h-auto w-full max-w-full rounded-lg bg-white"
          >
            <rect width="680" height="285" rx="8" fill="#FFFFFF" />
            {yTicks.map((yv, idx) => {
              const yy = toY(yv);
              return (
                <g key={idx}>
                  <line x1={x0} y1={yy} x2={x0 + pw} y2={yy} stroke="#ECE8DF" strokeWidth="1" />
                  <text
                    x={x0 - 8}
                    y={yy + 4}
                    textAnchor="end"
                    fill={C.sub}
                    fontSize="11.5"
                    fontFamily={MONO}
                  >
                    {yv}s
                  </text>
                </g>
              );
            })}
            {sim.points.map((p) => {
              const xx = toX(p.k);
              return (
                <g key={p.k}>
                  <line x1={xx} y1={y0 + ph} x2={xx} y2={y0 + ph + 5} stroke="#8A8296" strokeWidth="1.2" />
                  <text
                    x={xx}
                    y={y0 + ph + 19}
                    textAnchor="middle"
                    fill={C.sub}
                    fontSize="11"
                    fontFamily={MONO}
                  >
                    {p.k}
                  </text>
                </g>
              );
            })}
            <rect x={x0} y={y0} width={pw} height={ph} fill="none" stroke="#8A8296" strokeWidth="1.2" />
            <text x={x0 + pw / 2} y={19} textAnchor="middle" fill={C.ink} fontSize="13" fontWeight="700">
              {sim.workload.shortLabel}（規模: {sim.scale.label}）— 累積待ち時間の例（仮定値）
            </text>
            <text x={x0 + pw / 2} y={y0 + ph + 40} textAnchor="middle" fill={C.ink} fontSize="12" fontWeight="600">
              試行錯誤・再実行した回数 K
            </text>
            <text
              x={18}
              y={y0 + ph / 2}
              textAnchor="middle"
              transform={`rotate(-90 18 ${y0 + ph / 2})`}
              fill={C.ink}
              fontSize="12"
              fontWeight="600"
            >
              累積所要時間 (秒)
            </text>

            {sim.runs > 1 && (
              <>
                <polyline
                  fill="none"
                  stroke="#D97724"
                  strokeWidth="2.6"
                  strokeDasharray="7 4"
                  points={dynPoints}
                />
                <polyline
                  fill="none"
                  stroke={C.red}
                  strokeWidth="2.1"
                  strokeDasharray="3 3"
                  points={resPoints}
                />
                <polyline fill="none" stroke={C.greenText} strokeWidth="3.0" points={revPoints} />
              </>
            )}

            {sim.points.map((p) => (
              <g key={`mk-${p.k}`}>
                <circle cx={toX(p.k)} cy={toY(p.dynamicCum)} r="4.0" fill="#D97724" />
                <rect
                  x={toX(p.k) - 3.2}
                  y={toY(p.juliaRestartCum) - 3.2}
                  width="6.4"
                  height="6.4"
                  fill={C.red}
                />
                <circle cx={toX(p.k)} cy={toY(p.juliaReviseCum)} r="4.5" fill={C.greenText} />
              </g>
            ))}
          </svg>

          <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-xs">
            <span className="font-bold" style={{ color: C.greenText }}>
              ● 緑実線: Julia 常駐REPL + Revise ({sim.finalReviseSec}s)
            </span>
            <span className="font-bold" style={{ color: "#B85C11" }}>
              ● 橙破線: 動的純ループ・非融合 ({sim.finalDynamicSec}s)
            </span>
            <span className="font-bold" style={{ color: C.red }}>
              ■ 赤点線: Julia 毎回プロセス再起動 ({sim.finalRestartSec}s)
            </span>
          </div>
        </figure>

        <div
          role="status"
          aria-live="polite"
          className="mt-3 rounded-xl p-3.5 text-xs leading-6"
          style={{
            background: sim.workload.verdictKind === "parity" ? C.purpleSoft : C.greenSoft,
            border: "1px solid " + (sim.workload.verdictKind === "parity" ? "#DCC9E8" : "#BFE3B4"),
            color: C.ink,
          }}
        >
          <p className="font-bold" style={{ color: sim.workload.verdictKind === "parity" ? C.purpleDeep : C.greenText }}>
            {sim.runs}回試行した場合の試算　 Julia+Revise {sim.finalReviseSec}秒（2回目以降は1回 {sim.jlWarmSingleSec}秒） / 比較対象 {sim.finalDynamicSec}秒（1回 {sim.dynSingleSec}秒）
          </p>
          <p className="mt-1">
            <T>{sim.workload.summary}</T>
          </p>
        </div>

        <div className="mt-4 rounded-xl p-3.5" style={{ background: "#F8F6F1", border: "1px solid " + C.line }}>
          <div className="mb-2 text-xs font-bold" style={{ color: C.ink }}>
            1回の実行で仮定した一時メモリ割当（規模: {sim.scale.elements.toLocaleString()} 要素・ステップ）
          </div>
          <div className="flex flex-col gap-2 text-xs">
            <div>
              <div className="mb-1 flex flex-wrap justify-between gap-1">
                <span style={{ color: C.body }}>非融合の一時配列 / 動的ボクシング</span>
                <span style={{ fontFamily: MONO, color: C.red, fontWeight: 700 }}>{sim.unfusedKiB} KiB</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full" style={{ background: C.track }}>
                <div className="h-full rounded-full" style={{ width: `${unfusedPct}%`, background: C.red }} />
              </div>
            </div>
            <div>
              <div className="mb-1 flex flex-wrap justify-between gap-1">
                <span style={{ color: C.body }}>Julia 型安定ループ / `@.` ドット融合（事前確保）</span>
                <span style={{ fontFamily: MONO, color: C.greenText, fontWeight: 700 }}>{sim.fusedKiB} KiB</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full" style={{ background: C.track }}>
                <div className="h-full rounded-full" style={{ width: `${fusedPct}%`, background: C.greenText }} />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div
        className="min-w-0 rounded-2xl bg-white p-4 sm:p-5"
        style={{ border: "1px solid " + C.line }}
      >
        <h2 className="mb-2 text-base font-bold" style={{ color: C.ink }}>
          自分の環境で確かめる（全8レッスン）
        </h2>
        <p className="mb-3 text-xs leading-6" style={{ color: C.sub }}>
          まずは同じ平均を2回計算して、初回の待ち時間を確かめましょう。さらに詳しく調べるときは、メモリの使用量や繰り返し計測の結果も比べてみてください。
        </p>
        <div className="flex flex-col gap-2.5">
          {[
            {
              id: "jit-first-run",
              badge: "補13",
              title: "Juliaはなぜ速い？ 初回に時間がかかる理由",
              desc: "JuliaとRの実行画面で、平均の値と計算にかかった時間を読み分ける",
            },
            {
              id: "loops-broadcast",
              badge: "補15",
              title: "Juliaではなぜforループを使っていいの？",
              desc: "試行ごとの単位換算と、順序が大切な連続回数の計算を比べる",
            },
            {
              id: "multiple-dispatch",
              badge: "補16",
              title: "同じ関数で処理が変わる？ 多重ディスパッチ入門",
              desc: "反応時間と基準を数や配列に切り替えて、引き算に使うメソッドを確かめる",
            },
            {
              id: "type-stability",
              badge: "補17",
              title: "0と0.0で何が変わる？ 型安定性とJIT",
              desc: "条件分岐で返すゼロを切り替え、Juliaがどこまで型を予想できるかを調べる",
            },
            {
              id: "why-julia-visualized",
              badge: "補11",
              title: "プロットで見るJuliaの強みと適材適所",
              desc: "配列の計算で使うメモリや微分の誤差を調べ、RやPythonとの使い分けを考える",
            },
            {
              id: "julian-design-patterns",
              badge: "補12",
              title: "Juliaらしい設計技法：多重ディスパッチ・ゼロコスト構造体・マクロ",
              desc: "入力の型に応じて計算方法を選ぶ仕組みや、型とメモリ使用量の関係を学ぶ",
            },
            {
              id: "julia-introduction",
              badge: "01",
              title: "Juliaってなに?",
              desc: "Juliaが得意な計算を知り、対話画面で最初の1行を試す",
            },
            {
              id: "daily-workflow-tools",
              badge: "補10",
              title: "研究を加速するJulia実用ツールと開発習慣",
              desc: "同じ対話画面で関数を直し、計算の検算や時間の計測を繰り返す",
            },
          ].map((card) => (
            <button
              key={card.id}
              type="button"
              onClick={() => onOpen(card.id)}
              className="flex min-h-11 min-w-0 flex-wrap items-center gap-3 rounded-xl p-3 text-left transition-shadow hover:shadow-sm"
              style={{ background: "#FAF8F4", border: "1px solid " + C.line }}
            >
              <span
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-xs font-bold"
                style={{ background: C.purpleSoft, color: C.purpleDeep, fontFamily: MONO }}
              >
                {card.badge}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-bold" style={{ color: C.ink, overflowWrap: "anywhere" }}>
                  {card.title}
                </span>
                <span className="block text-xs" style={{ color: C.sub, overflowWrap: "anywhere" }}>
                  {card.desc}
                </span>
              </span>
              <span className="shrink-0 text-xs font-bold" style={{ color: C.purpleDeep }}>
                開く →
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   逆引き対訳・スターターレシピ・メリット図解画面 (#why-julia / #toolkit / #toolkit/recipes)
   ============================================================ */

function normalizeToolkitTab(t) {
  if (t === "why") return "why";
  if (t === "recipes") return "recipes";
  return "rosetta";
}

function RecipeFigure({ recipe }) {
  const { stem, alt, caption, edit } = recipe.figure;
  const png = import.meta.env.BASE_URL + "figures/recipes/" + stem + ".png";
  return (
    <figure className="mb-4 text-sm leading-6" style={{ color: C.body }}>
      <a href={png} target="_blank" rel="noreferrer" aria-label="完成図を新しいタブで拡大する">
        <img src={png} className="mx-auto max-h-[27rem] w-full object-contain" alt={alt} />
      </a>
      <figcaption className="mt-2">
        <p>{caption}</p>
        <p className="mt-2 rounded-xl p-3" style={{ background: C.purpleSoft, overflowWrap: "anywhere" }}>
          <T>{edit}</T>
        </p>
      </figcaption>
    </figure>
  );
}

function ToolkitView({
  onHome,
  onOpen,
  onCheat,
  initialQuery = "",
  initialTab = "rosetta",
  initialRecipeId = "",
  onTabChange,
}) {
  const [tab, setTab] = useState(() => normalizeToolkitTab(initialTab));
  const [group, setGroup] = useState("すべて");
  const [query, setQuery] = useState(initialQuery);
  const [rPackage, setRPackage] = useState("");
  const recipeRef = useRef(null);
  const searchRef = useRef(null);

  useEffect(() => {
    setTab(normalizeToolkitTab(initialTab));
  }, [initialTab]);

  useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    if (tab !== "recipes" || !initialRecipeId) return;
    const frame = requestAnimationFrame(() => {
      recipeRef.current?.focus({ preventScroll: true });
      recipeRef.current?.scrollIntoView({ block: "start" });
    });
    return () => cancelAnimationFrame(frame);
  }, [tab, initialRecipeId]);

  const switchTab = (nextTab, recipeId) => {
    setTab(nextTab);
    onTabChange?.(nextTab, recipeId);
  };

  const hasQuery = query.trim().length > 0;
  const visibleRosetta = useMemo(
    () => filterRosetta(ROSETTA_ITEMS, group, query, rPackage),
    [group, query, rPackage]
  );
  const activeRecipe = useMemo(
    () => STARTER_RECIPES.find((r) => r.id === initialRecipeId) || STARTER_RECIPES[0],
    [initialRecipeId]
  );

  return (
    <div className="rise">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <button
          className="inline-flex min-h-11 items-center text-sm font-bold"
          style={{ color: C.purpleDeep }}
          onClick={onHome}
        >
          ← もどる
        </button>
        <div className="flex flex-wrap items-center gap-3">
          {onCheat && (
            <button
              type="button"
              className="inline-flex min-h-11 items-center text-xs font-bold underline"
              style={{ color: C.purpleDeep }}
              onClick={() => onCheat(query)}
            >
              チートシート
            </button>
          )}
          <TriDots filled={3} size={10} />
        </div>
      </div>

      <h1 tabIndex={-1} className="mb-1 text-2xl font-bold tracking-tight" style={{ color: C.ink }}>
        Julia 逆引き・スターターレシピ
      </h1>
      <p className="mb-4 text-sm leading-6" style={{ color: C.sub }}>
        RやPythonの関数名を検索すると、Juliaでの書き方を確認できます。まずは mean や group_by を試してみましょう。レシピには実行前に用意するファイルやパッケージも示しています。
      </p>

      <div className="mb-5 flex flex-wrap gap-2" role="group" aria-label="ツール切り替え">
        {[
          { id: "why", label: "なぜJulia？（対話プロット）" },
          { id: "rosetta", label: `R・Python → Julia 逆引き対訳 (${ROSETTA_ITEMS.length})` },
          { id: "recipes", label: `目的別スターターレシピ (${STARTER_RECIPES.length})` },
        ].map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={active}
              onClick={() => switchTab(item.id)}
              className="inline-flex min-h-11 items-center rounded-xl px-3.5 py-2 text-xs font-bold"
              style={
                active
                  ? { background: C.purpleDeep, color: "#FFFFFF", border: "1.5px solid " + C.purpleDeep }
                  : { background: "#FFFFFF", color: C.body, border: "1.5px solid " + C.line }
              }
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {tab === "why" ? (
        <WhyJuliaInteractivePanel onOpen={onOpen} />
      ) : tab === "rosetta" ? (
        <div>
          <div role="search" aria-label="逆引き対訳検索" className="mb-3">
            <label className="mb-3 flex flex-wrap items-center gap-2 text-sm font-bold" style={{ color: C.ink }}>
              Rのパッケージで絞り込む
              <select className="min-h-11 min-w-0 max-w-full rounded-xl border bg-white px-3" style={{ borderColor: C.edge }}
                value={rPackage} onChange={(event) => setRPackage(event.target.value)}>
                <option value="">すべての対訳</option>
                {R_PACKAGES.map((pkg) => <option value={pkg} key={pkg}>{pkg}</option>)}
              </select>
            </label>
            <label htmlFor="toolkit-search" className="mb-1.5 block text-xs font-bold" style={{ color: C.ink }}>
              R・Python・Juliaの関数名ややりたいことで探す
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <input
                id="toolkit-search"
                ref={searchRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="例　mutate、pivot_wider、plot_model、np.where"
                className="min-h-11 w-full min-w-0 rounded-xl bg-white px-3 py-2 text-sm sm:w-auto sm:flex-1"
                style={{ border: "1.5px solid " + C.line, color: C.ink }}
              />
              {hasQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    searchRef.current?.focus();
                  }}
                  className="inline-flex min-h-11 shrink-0 items-center rounded-xl px-3 py-2 text-xs font-bold"
                  style={{ background: C.purpleSoft, color: C.purpleDeep }}
                >
                  クリア
                </button>
              )}
            </div>
            <p role="status" aria-live="polite" className="mt-2 text-xs" style={{ color: C.sub }}>
              {visibleRosetta.length} 件の対訳が一致
            </p>
          </div>

          <div className="mb-5 flex flex-wrap gap-2" role="group" aria-label="分野絞り込み">
            {ROSETTA_GROUPS.map((g) => {
              const active = group === g;
              return (
                <button
                  key={g}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setGroup(g)}
                  className="inline-flex min-h-11 items-center rounded-full px-3.5 py-1.5 text-xs font-bold"
                  style={
                    active
                      ? { background: C.purple, color: "#FFFFFF", border: "1.5px solid " + C.purple }
                      : { background: "#FFFFFF", color: C.body, border: "1.5px solid " + C.line }
                  }
                >
                  {g}
                </button>
              );
            })}
          </div>

          <details className="mb-4 rounded-xl px-3 text-sm leading-6" style={{ background: C.purpleSoft, color: C.body }}>
            <summary className="cursor-pointer py-3 font-bold" style={{ color: C.purpleDeep }}>
              例の読み方と実行準備（df・model・pkg&gt;）
            </summary>
            <div className="space-y-2 pb-3">
              <p>
                各例は独立しています。<code>df</code> はデータの表、<code>model</code> は推定済みのモデルです。
                例の中で作っていない場合は「使う前に」を読み、手元の表やモデルに合わせて名前と列を確認します。
              </p>
              <p>
                Juliaで <code>pkg&gt; add CSV DataFrames</code> と書いてあれば、<code>julia&gt;</code> で
                <code>]</code> を押し、<code>add CSV DataFrames</code> と入力して実行します。
                入力欄が空のときにBackspaceで戻り、<code>using CSV, DataFrames</code> で読み込みます。
              </p>
              <p>Pythonの <code>pd</code> と <code>np</code> は、<code>import pandas as pd</code> と <code>import numpy as np</code> で使える略称です。</p>
            </div>
          </details>

          {visibleRosetta.length === 0 ? (
            <div
              className="rounded-2xl bg-white p-5 text-sm leading-6"
              style={{ border: "1px solid " + C.line, color: C.sub }}
            >
              <p className="font-bold" style={{ color: C.ink }}>
                条件に一致する対訳が見つかりませんでした。
              </p>
              <button
                type="button"
                onClick={() => {
                  setGroup("すべて");
                  setRPackage("");
                  setQuery("");
                  searchRef.current?.focus();
                }}
                className="mt-3 inline-flex min-h-11 items-center rounded-xl px-3.5 py-2 text-xs font-bold"
                style={{ background: C.purpleSoft, color: C.purpleDeep }}
              >
                絞り込みと検索をリセット
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {visibleRosetta.map((item) => (
                <article
                  key={item.id}
                  className="min-w-0 rounded-2xl bg-white p-4 sm:p-5"
                  style={{ border: "1px solid " + C.line }}
                >
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <span
                      className="rounded-full px-2.5 py-0.5 text-xs font-bold"
                      style={{ background: C.purpleSoft, color: C.purpleDeep }}
                    >
                      {item.group}
                    </span>
                    <h2 className="min-w-0 text-base font-bold" style={{ color: C.ink, overflowWrap: "anywhere" }}>
                      {item.task}
                    </h2>
                  </div>

                  {item.download && (
                    <a href={import.meta.env.BASE_URL + item.download.path} download
                      className="inline-flex min-h-11 items-center text-sm font-bold underline"
                      style={{ color: C.purpleDeep, overflowWrap: "anywhere" }}>
                      ↓ {item.download.label}
                    </a>
                  )}
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    <div
                      className="min-w-0 rounded-xl p-2.5"
                      style={{ background: "#F8F6F1", border: "1px solid " + C.line }}
                    >
                      <div className="mb-1 text-xs font-bold" style={{ color: C.sub }}>
                        R{item.rPackages?.length ? "　" + item.rPackages.filter((p) => p !== "tidyverse").join(" / ") : ""}
                      </div>
                      <code
                        className="block whitespace-pre-wrap text-xs leading-5"
                        style={{ color: C.ink, fontFamily: MONO, overflowWrap: "anywhere" }}
                      >
                        {item.rCode}
                      </code>
                    </div>
                    <div
                      className="min-w-0 rounded-xl p-2.5"
                      style={{ background: "#F8F6F1", border: "1px solid " + C.line }}
                    >
                      <div className="mb-1 text-xs font-bold" style={{ color: C.sub }}>
                        Python
                      </div>
                      <code
                        className="block whitespace-pre-wrap text-xs leading-5"
                        style={{ color: C.ink, fontFamily: MONO, overflowWrap: "anywhere" }}
                      >
                        {item.pyCode}
                      </code>
                    </div>
                  </div>

                  <CodeBlock code={item.juliaCode} />

                  <div
                    className="rounded-xl p-3 text-xs leading-6"
                    style={{ background: "#FFF8EC", border: "1px solid #EFE0BE", color: "#6E4D12" }}
                  >
                    <span className="font-bold">使う前に　</span>
                    <T>{item.pitfall}</T>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center justify-end gap-x-4">
                    {item.recipeId && (
                      <button type="button" onClick={() => switchTab("recipes", item.recipeId)}
                        className="inline-flex min-h-11 items-center text-left text-xs font-bold underline"
                        style={{ color: C.purpleDeep }}>
                        → 完成図と作図レシピを開く
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onOpen(item.lessonId)}
                      className="inline-flex min-h-11 items-center text-left text-xs font-bold underline"
                      style={{ color: C.purpleDeep, overflowWrap: "anywhere" }}
                    >
                      → 関連レッスン「{item.lessonTitle}」を開く
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div>
          <p className="mb-3 text-sm leading-6" style={{ color: C.sub }}>
            目的や完成図から例を選び、コードをコピーするか、Juliaで実行できるファイルを保存できます。
          </p>
          <div role="group" aria-label="スターターレシピ選択">
            <h2 className="mb-2 text-sm font-bold">作図レシピを完成図から選ぶ</h2>
            <div className="mb-4 grid grid-cols-2 gap-2 md:grid-cols-3">
              {STARTER_RECIPES.filter((r) => r.figure).map((r) => (
                <button key={r.id} type="button" aria-pressed={r.id === activeRecipe.id}
                  className="flex min-w-0 flex-col gap-2 rounded-xl p-2 text-left text-xs font-bold"
                  onClick={() => switchTab("recipes", r.id)}
                  style={{ background: "#fff", color: C.ink, overflowWrap: "anywhere",
                    border: "2px solid " + (r.id === activeRecipe.id ? C.purpleDeep : C.line) }}>
                  <img alt="" className="aspect-[2/1] w-full object-contain"
                    src={import.meta.env.BASE_URL + "figures/recipes/" + r.figure.stem + ".png"} />
                  <span>{r.title}</span>
                </button>
              ))}
            </div>
            <h2 className="mb-2 text-sm font-bold">分析・開発のレシピ</h2>
            <div className="mb-5 grid gap-2 sm:grid-cols-2">
              {STARTER_RECIPES.filter((r) => !r.figure).map((r) => (
                <button key={r.id} type="button" aria-pressed={r.id === activeRecipe.id}
                  onClick={() => switchTab("recipes", r.id)}
                  className="min-h-11 min-w-0 rounded-xl px-3 py-2 text-left text-xs font-bold"
                  style={{ overflowWrap: "anywhere", border: "1px solid " + C.line,
                    background: r.id === activeRecipe.id ? C.purpleDeep : "#fff",
                    color: r.id === activeRecipe.id ? "#fff" : C.ink }}>
                  {r.title}
                </button>
              ))}
            </div>
          </div>

          <article
            key={activeRecipe.id}
            className="min-w-0 rounded-2xl bg-white p-4 sm:p-6"
            style={{ border: "1px solid " + C.line }}
          >
            <h2 ref={recipeRef} tabIndex={-1} className="mb-1 scroll-mt-5 text-lg font-bold"
              style={{ color: C.ink, overflowWrap: "anywhere" }}>
              {activeRecipe.title}
            </h2>
            <p className="mb-4 text-xs leading-5" style={{ color: C.sub }}>
              {activeRecipe.subtitle}
            </p>

            {activeRecipe.figure && <RecipeFigure recipe={activeRecipe} />}
            <div className="mb-4 flex flex-wrap items-center gap-2.5">
              {activeRecipe.figure?.trials && (
                <a href={import.meta.env.BASE_URL + "data/rt_data.csv"} download
                  className="inline-flex min-h-11 items-center text-sm font-bold underline" style={{ color: C.purpleDeep }}>
                  ↓ 練習用CSVを保存（rt_data.csv）
                </a>
              )}
              <a
                download={activeRecipe.filename}
                href={"data:text/plain;charset=utf-8," + encodeURIComponent(activeRecipe.code + "\n")}
                className="inline-flex min-h-11 items-center rounded-full px-4 py-2 text-xs font-bold transition-opacity hover:opacity-85"
                style={{ background: C.purple, color: "#FFFFFF", overflowWrap: "anywhere" }}
              >
                ↓ .jl ファイルを保存 ({activeRecipe.filename})
              </a>
              <button
                type="button"
                onClick={() => onOpen(activeRecipe.lessonId)}
                className="inline-flex min-h-11 items-center rounded-full px-4 py-2 text-left text-xs font-bold"
                style={{ background: C.purpleSoft, color: C.purpleDeep, overflowWrap: "anywhere" }}
              >
                → 関連レッスン「{activeRecipe.lessonTitle}」
              </button>
            </div>

            <div className="mb-1 text-xs font-bold" style={{ color: C.ink }}>
              1. パッケージ・実行準備（専用プロジェクト環境で実行）
            </div>
            {activeRecipe.figure ? (
              <>
                <p className="text-sm leading-6" style={{ color: C.body }}>
                  新しいフォルダにファイルを保存し、同じ場所でJuliaを起動します。初回は <code>julia&gt;</code> で次の3行を実行します。
                  次回は最初の2行で同じ環境に戻れます。
                </p>
                <CodeBlock code={`import Pkg\nPkg.activate(".")\nPkg.add(${JSON.stringify(activeRecipe.pkgCmd.slice("pkg> add ".length).split(" "))})`} />
                <p className="text-sm leading-6" style={{ color: C.body, overflowWrap: "anywhere" }}>
                  続けて次の行を実行すると、作業フォルダに
                  {activeRecipe.figure.stem} のPDFとPNG{activeRecipe.figure.stem !== "fig1_publication" && "、集計値のCSV"}ができます。
                  同名のファイルは上書きされます。
                </p>
                <CodeBlock code={`include("${activeRecipe.filename}")`} />
              </>
            ) : <CodeBlock code={activeRecipe.pkgCmd} />}

            <div className="mb-1 mt-4 text-xs font-bold" style={{ color: C.ink }}>
              2. スタータースクリプト（{activeRecipe.filename}）
            </div>
            <CodeBlock code={activeRecipe.code} />

            <div
              className="mt-4 rounded-xl p-4"
              style={{ background: C.greenSoft, border: "1px solid #BFE3B4" }}
            >
              <div className="mb-2 text-xs font-bold" style={{ color: C.greenText }}>
                3. 実データへ適用する前の3点チェック
              </div>
              <ul className="flex flex-col gap-1.5 text-xs leading-6" style={{ color: C.ink }}>
                {activeRecipe.checklist.map((item, idx) => (
                  <li key={idx} className="min-w-0" style={{ overflowWrap: "anywhere" }}>
                    ✓ <T>{item}</T>
                  </li>
                ))}
              </ul>
            </div>
          </article>
        </div>
      )}
      <div className="h-8" />
    </div>
  );
}


export { LessonView, Home, CheatSheet, ToolkitView, Sidebar };
