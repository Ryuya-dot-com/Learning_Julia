import { useEffect, useRef, useState } from "react";
import { Btn, CodeBlock, T } from "../components.jsx";
import PairedLab from "./PairedLab.jsx";
import ConsoleScreen from "../ConsoleScreen.jsx";
import { C } from "../theme.js";
import { analysisOutput, checkStep, ms, predictions, readTrials, reportLines, rules, summarize } from "./rt.js";
import julia from "./rt-study.jl?raw";
import r from "./rt-study.R?raw";
import "./study.css";

const csvUrl = import.meta.env.BASE_URL + "data/rt_data.csv";
const steps = [
  ["計画", "文字と色が違うと、答えるのが遅くなる？", "試行を数える"],
  ["確認", "表の1行は何を表す？", "条件ごとにまとめる"],
  ["集計", "同じ人の中で差を求める", "3人の結果を見る"],
  ["解釈", "どこまで言える？", "報告を書く"],
  ["報告", "結果を自分の言葉で伝える"],
];

function Choices({ title, name, options, answer, update }) {
  return (
    <fieldset className="mt-5 min-w-0">
      <legend className="mb-2 font-bold">{title}</legend>
      {Object.entries(options).map(([key, label]) => (
        <label className="rt-choice" key={key}>
          <input type="radio" name={name} checked={answer === key} onChange={() => update(name, key)} />
          <span><T>{label}</T></span>
        </label>
      ))}
    </fieldset>
  );
}

function NumberEntry({ title, unit, name, value, update }) {
  return (
    <label className="mt-3 block min-w-0 max-w-full font-bold">
      {title}
      <span className="mt-1 flex flex-wrap items-center gap-2 font-normal">
        <input className="w-28 min-w-0 max-w-full rounded-lg border px-3 text-base tabular-nums"
          inputMode={unit === "ミリ秒" ? "decimal" : "numeric"} value={value || ""} name={name}
          autoComplete="off" onChange={(event) => update(name, event.target.value)} />
        {unit}
      </span>
    </label>
  );
}

function Plan({ answers, update }) {
  return (
    <>
      <p>画面の文字を見て、インクの色に対応するボタンを押す実験です。次の2つはどちらも、正しい答えが「赤」です。</p>
      <div className="rt-words my-4 grid grid-cols-2 gap-2 text-center">
        {["赤", "青"].map((word, i) => (
          <div className="rounded-xl p-3" style={{ background: C.paper }} key={word}>
            <div className="font-bold">{i === 0 ? "一致" : "不一致"}</div>
            <div className="py-3 text-4xl font-bold" style={{ color: C.redText }}>{word}</div>
            <div className="text-xs leading-5">文字は{word}<br />インクは赤</div>
          </div>
        ))}
      </div>
      <p>同じ人が両方の条件を試します。文字が出てからボタンを押すまでの時間が<strong>反応時間</strong>です。1回の回答を1試行と数えます。</p>
      <p className="mt-3">同じ人の中で、条件ごとの平均反応時間を比べます。「不一致 − 一致」がプラスなら、不一致のときに長くかかったことになります。</p>
      <Choices title="どちらが長いと予想しますか？" name="prediction" options={predictions}
        answer={answers.prediction} update={update} />
      <Choices title="どの試行を使いますか？" name="rule" options={{
        correct: "正解試行のみ　正しく答えたときの速さを調べる",
        all: "全試行　誤答も含めてボタンを押すまでの速さを調べる",
      }} answer={answers.rule} update={update} />
      <p className="mt-3 text-sm">どの予想・計画でも進めます。結果を見る前に選んだ計画は、後で変更しても報告に残ります。</p>
    </>
  );
}

function StudyTable({ title, children }) {
  return (
    <div className="my-4">
      <p className="mb-1 text-sm font-bold">{title}</p>
      <p className="rt-table-hint mb-1 text-xs">表を左右に動かすと、ほかの列も読めます。</p>
      <div role="region" aria-label={title} tabIndex={0} className="overflow-x-auto">
        <table aria-label={title}>{children}</table>
      </div>
    </div>
  );
}

function TrialCheck({ answers, update, trials }) {
  return (
    <>
      <p>1行がボタンを押した1回分の記録です。同じ人の行には同じIDが付きます。1秒は1,000ミリ秒です。</p>
      <StudyTable title={`練習用データ　全${trials.length}試行`}>
        <thead><tr><th>ID</th><th>条件</th><th>ミリ秒</th><th>回答</th></tr></thead>
        <tbody>
          {trials.map((trial, i) => {
            const omit = !trial.correct && answers.rule === "correct";
            return (
              <tr key={i} className={omit ? "rt-omit" : ""}>
                <td>{trial.id}</td>
                <td>{trial.cond === "cong" ? "一致" : "不一致"}</td>
                <td>{trial.rt.toFixed(1)}</td>
                <td>{trial.correct ? "正解" : omit ? "誤答・除外" : "誤答"}</td>
              </tr>
            );
          })}
        </tbody>
      </StudyTable>
      <p className="text-sm"><T>CSVでは `id` が参加者、`rt` が反応時間（ミリ秒）です。条件を表す `cond` 列の `cong` は一致、`incong` は不一致です。`correct` 列の `true` が正解、`false` が誤答です。</T></p>
      <div className="flex flex-wrap gap-x-8">
        <NumberEntry title="参加者は何人？" name="participants" unit="人" value={answers.participants} update={update} />
        <NumberEntry title="分析に使う試行は何件？" name="count" unit="件" value={answers.count} update={update} />
      </div>
      <details>
        <summary>数え方のヒント</summary>
        <p>同じIDは1人と数えます。各人の4行のうち、計画で選んだ行だけを数えて足しましょう。</p>
      </details>
      <details>
        <summary>JuliaとRで行を選ぶ</summary>
        <p><T>練習用の表を `df` と呼びます。計画に使う行を選んで `rows` という名前を付けます。全試行を使う場合は表をそのまま使います。</T></p>
        {answers.rule === "correct" && (
          <p className="mt-2"><T>Juliaでは `df.correct` が正解の行を示し、カンマの後の `:` は全列を残す指定です。Rでは `as.logical` で文字列の正誤を真偽値に変換します。</T></p>
        )}
        <CodeBlock code={answers.rule === "correct" ? "rows = df[df.correct, :]" : "rows = df"} />
        <CodeBlock lang="R" code={answers.rule === "correct" ? "rows <- df[as.logical(df$correct), ]" : "rows <- df"} />
      </details>
    </>
  );
}

function Calculate({ answers, result, update }) {
  const first = result.people[0];
  return (
    <>
      <p>参加者{result.people.length}人、分析に使うのは{result.n}試行です。各人の反応時間を一致と不一致に分けて平均します。かっこの中は使った試行数です。</p>
      <StudyTable title="参加者別の平均反応時間（ミリ秒）">
        <thead><tr><th>ID</th><th>一致</th><th>不一致</th></tr></thead>
        <tbody>{result.people.map((p) => (
          <tr key={p.id}><th scope="row">{p.id}</th>
            <td>{ms(p.cong)} <span>({p.nCong}件)</span></td>
            <td>{ms(p.incong)} <span>({p.nIncong}件)</span></td>
          </tr>
        ))}</tbody>
      </StudyTable>
      <p>たとえばP01の一致は、512.5と498.2を足して2で割った505.35ミリ秒です。</p>
      <Choices name="grouping" title="Juliaでこの平均を作るとき、何を使って行を分けますか？"
        options={{ cond: "条件だけ　`groupby(rows, :cond)`",
          both: "参加者と条件　`groupby(rows, [:id, :cond])`",
          id: "参加者だけ　`groupby(rows, :id)`" }}
        answer={answers.grouping} update={update} />
      <p className="mt-2 text-sm"><T>`rows` は選んだ試行の表です。`groupby` は指定した列の値が同じ行をまとめます。`:id` は参加者の列、`:cond` は条件の列を指します。2列を指定するときは `[ ]` で囲みます。</T></p>
      <NumberEntry title={first.id + "の差（不一致 − 一致）は？"} unit="ミリ秒" name="gap" value={answers.gap} update={update} />
      <details>
        <summary>計算のヒント</summary>
        <p>{ms(first.incong)} − {ms(first.cong)} です。小数点をそろえて引きます。Juliaの対話画面では半角のマイナス記号を使います。</p>
        <CodeBlock code={ms(first.incong) + " - " + ms(first.cong)} />
      </details>
    </>
  );
}

function Interpret({ answers, update, result, results }) {
  const { people, paired } = result;
  const scale = Math.ceil(Math.max(...people.map((p) => p.gap)) / 20) * 20;
  const first = results.correct.people[0];
  return (
    <>
      <p>3人とも不一致のほうが長くなりました。1人ずつ求めた差を足して3で割ると、平均は<strong>{ms(paired)}ミリ秒</strong>です。</p>
      <details>
        <summary>JuliaとRで差を求める</summary>
        <p><T>`rows` は計画で選んだ試行です。Juliaでは参加者と条件でグループを作り、`combine` で反応時間の平均を計算します。`unstack` で2条件を隣に並べ、`.-` で行ごとに引きます。</T></p>
        <CodeBlock code={`means = combine(groupby(rows, [:id, :cond]), :rt => mean => :avg)
paired = unstack(means, :id, :cond, :avg)
gaps = paired.incong .- paired.cong
round(mean(gaps), digits=2)`} />
        <p><T>Rなら `tapply` で、参加者を行、条件を列にした平均の表を作れます。</T></p>
        <CodeBlock lang="R" code={`m <- with(rows, tapply(rt, list(id, cond), mean))
gaps <- m[, "incong"] - m[, "cong"]
round(mean(gaps), 2)`} />
        <p className="text-sm">両方とも最後の行で小数第2位まで表示します。CSVの読み込みから試せるコードは次の報告画面で保存できます。</p>
      </details>
      <figure className="my-4 rounded-xl p-4" style={{ background: C.paper }}>
        <figcaption className="mb-3 text-sm font-bold">不一致 − 一致（ミリ秒）</figcaption>
        {people.map((p) => (
          <div className="rt-bar my-2 flex items-center gap-3 text-sm tabular-nums" key={p.id}>
            <span>{p.id}</span>
            <span className="h-3 flex-1 rounded-r" style={{ background: C.track }} aria-hidden="true">
              <span className="block h-full rounded-r" style={{ width: (p.gap / scale * 100) + "%", background: C.purple }} />
            </span>
            <strong className="w-14 text-right">{ms(p.gap)}</strong>
          </div>
        ))}
        <p className="mt-3 text-xs">棒は0から始まり、長いほど条件差が大きいことを示します。</p>
      </figure>
      <p>予想は「{predictions[answers.prediction]}」でした。試行の選び方や平均を取る順番を変えると、どのくらい結果が動くでしょうか。</p>
      <StudyTable title="集計のしかたと条件差（ミリ秒）">
        <thead><tr><th>使う試行</th><th>1人ずつ<br />差を計算</th><th>試行を<br />まとめる</th></tr></thead>
        <tbody>{Object.entries(results).map(([key, entry]) => (
          <tr key={key}>
            <th scope="row">{rules[key]}<br />{entry.n}件</th>
            <td className={key === answers.rule ? "rt-main" : ""}>
              {ms(entry.paired)}{key === answers.rule && <span className="block text-xs">今回の計画</span>}
            </td>
            <td>{ms(entry.pooled)}</td>
          </tr>
        ))}</tbody>
      </StudyTable>
      <p>全試行なら全員が各条件に2回ずつ答えています。正解に絞ると、P01は一致が{first.nCong}件、不一致が{first.nIncong}件です。試行をまとめると、正解数の多い人ほどその条件の平均に強く影響します。</p>
      <Choices title="今回の計画に合う報告はどれですか？" name="conclusion" answer={answers.conclusion} update={update}
        options={{
          population: "今後、誰に試しても同じ条件差が出る。",
          independent: "1試行を1人として、独立した" + result.n + "人を比較した。",
          sample: "今回の3人では、不一致のほうが平均" + ms(paired) + "ミリ秒長かった。",
        }} />
    </>
  );
}

function Reproduce({ results }) {
  const file = (name, code) => (
    <a href={"data:text/plain;charset=utf-8," + encodeURIComponent(code)} download={name}>{name} を保存</a>
  );
  return (
    <details>
      <summary>Julia・Rで同じ結果を出す</summary>
      <p>CSVと使いたい言語のファイルを同じフォルダに保存します。どちらも、正解だけの集計と全試行の集計を順に表示します。</p>
      <div className="flex flex-wrap gap-x-4 text-sm">
        <a download href={csvUrl}>rt_data.csv を保存</a>
        {file("rt-study.jl", julia)}
        {file("rt-study.R", r)}
      </div>
      <details>
        <summary>Juliaで実行する手順とコード</summary>
        <p><T>保存したフォルダでターミナルを開き、`julia` と入力して起動します。初回は `julia&gt;` で `]` を押し、`pkg&gt;` で `add CSV DataFrames` を実行します。空の入力欄でBackspaceを押して `julia&gt;` に戻り、`include("rt-study.jl")` を実行します。</T></p>
        <CodeBlock code={julia} />
        <ConsoleScreen name="julia-report" />
      </details>
      <details>
        <summary>Rで実行する手順とコード</summary>
        <p><T>保存したフォルダでターミナルを開き、`Rscript --vanilla rt-study.R` と入力します。すでにRを起動しているときは、代わりに `source("rt-study.R")` を使えます。`as.logical` で正誤を真偽値に変換し、`tapply` で参加者と条件の組ごとに平均します。</T></p>
        <CodeBlock code={r} lang="R" />
        <ConsoleScreen name="r-report" />
      </details>
      <p className="mt-3"><T>`correct` は正解のみ、`all` は全試行です。`n` は試行数、`paired` は参加者ごとの条件差の平均、`pooled` は試行をまとめた条件別平均の差です。</T></p>
      <CodeBlock code={analysisOutput(results)} lang="出力例" copyable={false} />
    </details>
  );
}

function Report({ answers, update, result, results }) {
  const lines = reportLines(results, answers);
  const draft = answers.drafts?.[answers.rule] || "";
  function download() {
    const text = [...lines, ...(draft.trim() ? ["", "自分で書いた結果", draft.trim()] : [])].join("\n");
    const url = URL.createObjectURL(new Blob([text + "\n"], { type: "text/plain;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "rt-report.txt";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <>
      <p>参加者は{result.people.length}人、使ったのは{result.n}試行。不一致から一致を引いた差の平均は{ms(result.paired)}ミリ秒です。初めて読む人にも分かる一文にしてみましょう。</p>
      <label className="mt-4 block font-bold" htmlFor="rt-report">自分で書いた結果（任意）</label>
      <textarea id="rt-report" rows={4} value={draft} className="mt-2 w-full rounded-xl border p-3 text-base"
        onChange={(e) => update("drafts", { ...answers.drafts, [answers.rule]: e.target.value })}
        placeholder="今回の参加者について、どの試行を使って何を比べたかを書きます。" />
      <p className="text-sm">人数と試行数、差の向きと単位を入れましたか？　自由記述の採点はありません。下の例と比べてみましょう。</p>
      <details>
        <summary>報告例を読む</summary>
        {lines.slice(1).map((line) => <p className="mb-2" key={line}>{line}</p>)}
      </details>
      <div className="rt-save my-5 rounded-xl p-4" style={{ background: C.greenSoft }}>
        <h3 className="font-bold" style={{ color: C.greenText }}>5つのステップを終えました</h3>
        <p className="my-2 text-sm">計画、個人ごとの値、報告例、入力した文章を1つのテキストに保存できます。入力内容は外部に送信されず、再読み込みで消えます。</p>
        <Btn type="button" className="min-h-11" onClick={download}>報告を保存する</Btn>
      </div>
      <a href="#study/report">次の実習へ　JuliaとQuartoでHTMLレポートを作る →</a>
      <div><a href="#lesson/r-to-julia">RからJuliaを呼んで、同じ3人の差を確かめる →</a></div>
      <Reproduce results={results} />
      <PairedLab results={results} rule={answers.rule} />
      <p className="mt-4">次は、正解数の違いがもっと大きいデータを想像してください。反応の遅い人ほど正解が多いとき、試行をまとめた平均には誰の反応時間が強く反映されるでしょうか。</p>
      <a href="#lesson/groupby-join">集計と結合を復習する →</a>
    </>
  );
}

const panels = [Plan, TrialCheck, Calculate, Interpret, Report];

export default function ReactionStudy(props) {
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (failed) return;
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(csvUrl, { signal: controller.signal });
        if (!response.ok) throw new Error("CSV " + response.status);
        const trials = readTrials(await response.text());
        const results = { correct: summarize(trials, "correct"), all: summarize(trials, "all") };
        if (!controller.signal.aborted) setData({ trials, results });
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      }
    }
    load();
    return () => controller.abort();
  }, [failed]);

  if (failed) return (
    <div>
      <p role="alert" className="mb-3">練習用の反応時間データを読み込めませんでした。接続を確認してください。</p>
      <Btn onClick={() => setFailed(false)}>もう一度読み込む</Btn>
      <Btn kind="quiet" onClick={props.onHome}>一覧に戻る</Btn>
    </div>
  );
  if (!data) return <p role="status">反応時間データを読み込んでいます…</p>;
  return <StudyForm {...props} {...data} />;
}

function StudyForm({ state, setState, onHome, trials, results }) {
  const [feedback, setFeedback] = useState("");
  const heading = useRef(null);
  const step = state.step;
  const result = results[state.rule];
  const Panel = panels[step];

  useEffect(() => {
    heading.current.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, [step]);

  function update(name, value) {
    setFeedback("");
    const reset = name === "rule" ? { count: "", gap: "", conclusion: "" } : {};
    setState({ ...state, ...reset, [name]: value });
  }

  function advance(event) {
    event.preventDefault();
    if (step === steps.length - 1) return;
    const message = checkStep(step, state, result);
    if (message) {
      setFeedback(message);
      return;
    }
    setFeedback("");
    setState({
      ...state, step: step + 1,
      initial: state.initial || { prediction: state.prediction, rule: state.rule },
    });
  }

  return (
    <div className="rt-study">
      <button type="button" className="mb-3 min-h-11 text-sm font-bold" style={{ color: C.purpleDeep }} onClick={onHome}>
        ← レッスン一覧
      </button>
      <h1 className="mb-3 text-2xl font-bold">反応時間の研究実習</h1>
      {step === 0 && (
        <p className="mb-4 text-sm">心理学の実験を想定した練習用データで、計画から結果の報告までを体験します。ブラウザだけで進められます。再読み込みで入力が消えるので、最後に報告を保存しましょう。</p>
      )}
      <ol className="mb-5 flex gap-1 text-center text-xs font-bold" aria-label="実習の進みぐあい">
        {steps.map(([label], i) => (
          <li key={label} className="min-w-0 flex-1 rounded-md py-2" aria-current={i === step ? "step" : undefined}
            style={i === step ? { background: C.purpleDeep, color: "white" }
              : i < step ? { background: C.greenSoft, color: C.greenText }
              : { background: C.track, color: C.body }}>
            {i + 1} {label}
          </li>
        ))}
      </ol>
      <form className="rounded-2xl border bg-white p-4 sm:p-6" style={{ borderColor: C.line }} onSubmit={advance}>
        <h2 ref={heading} tabIndex={-1} className="mb-4 text-xl font-bold">
          <span className="sr-only">{step + 1} / {steps.length}　</span>{steps[step][1]}
        </h2>
        {step > 0 && <div className="mb-4 rounded-lg px-3 py-2 text-sm font-bold" style={{ background: C.purpleSoft, color: C.purpleDeep }}>
          計画　{rules[state.rule]}で比較
        </div>}
        <Panel answers={state} update={update} result={result} trials={trials} results={results} />
        {feedback && <p role="alert" className="mt-4 rounded-lg p-3 text-sm font-bold" style={{ color: C.redText, background: C.redSoft }}>{feedback}</p>}
        <div className="rt-actions mt-5 flex flex-wrap items-center justify-between gap-2">
          {step > 0 && (
            <Btn kind="quiet" type="button" className="min-h-11"
              onClick={() => { setFeedback(""); setState({ ...state, step: step - 1 }); }}>← 前へ</Btn>
          )}
          {step < steps.length - 1
            ? <Btn className="min-h-11" type="submit">{steps[step][2]} →</Btn>
            : <Btn kind="quiet" type="button" className="min-h-11" onClick={onHome}>一覧へ戻る</Btn>}
        </div>
      </form>
    </div>
  );
}
