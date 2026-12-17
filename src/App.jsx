import { lazy, Suspense, useState, useEffect, useCallback, useRef } from "react";
import { C, JP, GLOBAL_CSS } from "./theme.js";
import { LessonView, Home, CheatSheet, ToolkitView, Sidebar } from "./views.jsx";
import { LESSONS, loadLesson } from "./data/lessons/index.js";
import { LEARNING_PATHS } from "./data/toolkit.js";
import { parseHashRoute, formatHashRoute } from "./route.js";

/* ============================================================
   アプリ本体
   進捗はセッション内のみ保持する(意図的に永続化しない——仕様5節)。
   リロードでリセットされる。
   ============================================================ */

// 「次のレッスン」の遷移規則(仕様4.4b):
// - 番号付きレッスンは num 連番で次へ。最後の番号付きが終端で、
//   番号なしトラック(bridge/extra)へは流れ込まない
// - 番号なしレッスンは同一セクション内のみ次へ
function nextLessonOf(lesson, path) {
  // 選択コース内では、番号やセクションをまたいでも指定順に進める。
  if (Array.isArray(path.lessonIds)) {
    const index = path.lessonIds.indexOf(lesson.id);
    if (index >= 0) return LESSONS.find((l) => l.id === path.lessonIds[index + 1]) || null;
  }
  if (lesson.num != null) {
    return LESSONS.find((l) => l.num === lesson.num + 1) || null;
  }
  const secLessons = LESSONS.filter((l) => l.section === lesson.section);
  const i = secLessons.findIndex((l) => l.id === lesson.id);
  return secLessons[i + 1] || null;
}

function LessonRoute({ meta, step, onStepChange, progress, activePath, onAnswer, onHome, onOpen, onCheat, onToolkit }) {
  const [state, setState] = useState({ lesson: null, error: null });

  useEffect(() => {
    let active = true;
    loadLesson(meta.id).then(
      (lesson) => active && setState({ lesson, error: null }),
      (error) => active && setState({ lesson: null, error })
    );
    return () => {
      active = false;
    };
  }, [meta.id]);

  if (state.error) {
    return (
      <div className="rise rounded-2xl bg-white p-5" role="alert" style={{ border: "1px solid " + C.line }}>
        <h1 className="text-lg font-bold">レッスンを読み込めませんでした</h1>
        <p className="mt-2 text-sm" style={{ color: C.sub }}>
          通信状態を確認して、ページを再読み込みしてください。
        </p>
        <button className="mt-4 min-h-11 text-sm font-bold underline" style={{ color: C.purpleDeep }} onClick={onHome}>
          ← ホームへもどる
        </button>
      </div>
    );
  }

  if (!state.lesson) {
    return (
      <div className="rise rounded-2xl bg-white p-5 text-sm" role="status" style={{ border: "1px solid " + C.line, color: C.sub }}>
        「{meta.title}」を読み込んでいます…
      </div>
    );
  }

  const lesson = state.lesson;
  const next = nextLessonOf(meta, activePath);
  const done = progress.done[lesson.id] || [];
  const missed = progress.missed[lesson.id] || [];
  return (
    <LessonView
      lesson={lesson}
      activePath={activePath}
      step={step}
      onStepChange={onStepChange}
      doneSet={new Set(done)}
      firstSet={new Set(done.filter((i) => !missed.includes(i)))}
      onAnswer={(i, correct) => onAnswer(lesson.id, i, correct)}
      onHome={onHome}
      hasNext={next != null}
      onNextLesson={() => next && onOpen(next.id)}
      onCheat={onCheat}
      onToolkit={onToolkit}
    />
  );
}

const ReportGuide = lazy(() => import("./study/ReportGuide.jsx"));
const ReactionStudy = lazy(() => import("./study/ReactionStudy.jsx"));

function pathForId(id) {
  return LEARNING_PATHS.find((p) => p.id === id) || LEARNING_PATHS[0];
}

function homeForPath(path) {
  return { name: "home", pathId: Array.isArray(path.lessonIds) ? path.id : undefined };
}

export default function JuliaLearningApp() {
  const [view, setView] = useState(() => (
    typeof window !== "undefined"
      ? parseHashRoute(window.location.hash, LESSONS, LEARNING_PATHS) || { name: "home" }
      : { name: "home" }
  ));
  const mainRef = useRef(null);
  const viewKey = view.name === "lesson" ? view.id : view.name;
  const previousView = useRef(viewKey);

  const syncHistory = useCallback((nextView, mode = "push") => {
    if (typeof window === "undefined") return;
    const hash = formatHashRoute(nextView);
    if (window.location.hash === hash) return;
    const targetUrl = window.location.pathname + window.location.search + hash;
    if (mode === "replace") {
      window.history.replaceState(null, "", targetUrl);
    } else {
      window.history.pushState(null, "", targetUrl);
    }
  }, []);

  const navigate = useCallback((nextView) => {
    syncHistory(nextView, "push");
    setView(nextView);
  }, [syncHistory]);

  const handleStepChange = useCallback((id, step) => {
    const nextView = { name: "lesson", id, step };
    syncHistory(nextView, "replace");
    setView((prev) => (prev.name === "lesson" && prev.id === id ? nextView : prev));
  }, [syncHistory]);

  useEffect(() => {
    const onLocationChange = () => {
      const parsed = parseHashRoute(window.location.hash, LESSONS, LEARNING_PATHS);
      if (!parsed) return;
      if (parsed.name === "home") setActivePath(pathForId(parsed.pathId));
      setView((prev) => {
        if (
          prev.name === parsed.name &&
          prev.pathId === parsed.pathId &&
          prev.id === parsed.id &&
          prev.recipeId === parsed.recipeId &&
          (prev.step || 1) === (parsed.step || 1) &&
          (prev.tab || "rosetta") === (parsed.tab || "rosetta")
        ) {
          return prev;
        }
        return parsed;
      });
    };
    window.addEventListener("popstate", onLocationChange);
    window.addEventListener("hashchange", onLocationChange);
    return () => {
      window.removeEventListener("popstate", onLocationChange);
      window.removeEventListener("hashchange", onLocationChange);
    };
  }, []);

  useEffect(() => {
    const title = view.name === "lesson" ? LESSONS.find((l) => l.id === view.id)?.title :
      view.name === "report" ? "JuliaとQuartoでHTMLレポートを作る" :
      view.name === "study" ? "反応時間の研究実習" :
      view.name === "cheat" ? "Julia チートシート" :
      view.name === "toolkit" ? "Julia 逆引き・スターターレシピ" : null;
    document.title = title ? `${title} — はじめてのJulia` : "はじめてのJulia — 研究室のためのプログラミング入門";
    if (previousView.current !== viewKey) {
      (mainRef.current.querySelector("h1") || mainRef.current).focus();
      window.scrollTo({ top: 0 });
    }
    previousView.current = viewKey;
  }, [viewKey]);
  // 再訪時にも初見判定を保つため、未クリアの問題も含めて誤答を記録する。
  const [progress, setProgress] = useState({ done: {}, missed: {} });
  const [study, setStudy] = useState({ step: 0 });
  const [activePath, setActivePath] = useState(() => pathForId(view.pathId));
  const selectPath = (path) => {
    setActivePath(path);
    const home = homeForPath(path);
    syncHistory(home, "replace");
    setView(home);
  };
  const [cheatQuery, setCheatQuery] = useState("");
  const [toolkitQuery, setToolkitQuery] = useState("");

  const recordAnswer = useCallback((lid, i, correct) => {
    const key = correct ? "done" : "missed";
    setProgress((prev) => {
      const cur = prev[key][lid] || [];
      if (cur.includes(i)) return prev;
      return { ...prev, [key]: { ...prev[key], [lid]: [...cur, i] } };
    });
  }, []);

  const openLesson = useCallback((id) => navigate({ name: "lesson", id, step: 1 }), [navigate]);
  const openHome = useCallback(() => navigate(homeForPath(activePath)), [navigate, activePath]);
  const openCheat = useCallback((initialQuery) => {
    setCheatQuery(typeof initialQuery === "string" ? initialQuery : "");
    navigate({ name: "cheat" });
  }, [navigate]);
  const openToolkit = useCallback((initialQuery, tab = "rosetta", recipeId = "") => {
    setToolkitQuery(typeof initialQuery === "string" ? initialQuery : "");
    const normalized = tab === "why" ? "why" : tab === "recipes" ? "recipes" : "rosetta";
    navigate({ name: "toolkit", tab: normalized, recipeId });
  }, [navigate]);
  const handleToolkitTab = useCallback((tab, recipeId) => {
    const normalized = tab === "why" ? "why" : tab === "recipes" ? "recipes" : "rosetta";
    const nextView = { name: "toolkit", tab: normalized, recipeId };
    syncHistory(nextView, "replace");
    setView(nextView);
  }, [syncHistory]);

  const reset = () => {
    setProgress({ done: {}, missed: {} });
    setStudy({ step: 0 });
    setActivePath(LEARNING_PATHS[0]);
    navigate({ name: "home" });
  };

  let body = null;
  if (view.name === "lesson") {
    const meta = LESSONS.find((l) => l.id === view.id) || LESSONS[0];
    body = (
      <LessonRoute
        key={meta.id}
        meta={meta}
        step={view.step || 1}
        onStepChange={(step) => handleStepChange(meta.id, step)}
        progress={progress}
        activePath={activePath}
        onAnswer={recordAnswer}
        onHome={openHome}
        onOpen={openLesson}
        onCheat={openCheat}
        onToolkit={openToolkit}
      />
    );
  } else if (view.name === "report") {
    body = (
      <Suspense fallback={<p role="status">実習を読み込んでいます…</p>}>
        <ReportGuide onHome={openHome} rule={study.rule} />
      </Suspense>
    );
  } else if (view.name === "study") {
    body = (
      <Suspense fallback={<p role="status">実習を読み込んでいます…</p>}>
        <ReactionStudy state={study} setState={setStudy} onHome={openHome} />
      </Suspense>
    );
  } else if (view.name === "cheat") {
    body = <CheatSheet onHome={openHome} onToolkit={openToolkit} initialQuery={cheatQuery} />;
  } else if (view.name === "toolkit") {
    body = (
      <ToolkitView
        onHome={openHome}
        onOpen={openLesson}
        onCheat={openCheat}
        initialQuery={toolkitQuery}
        initialTab={view.tab || "rosetta"}
        initialRecipeId={view.recipeId}
        onTabChange={handleToolkitTab}
      />
    );
  } else {
    body = (
      <Home
        studyStep={study.step}
        lessons={LESSONS}
        progress={progress}
        onOpen={openLesson}
        onCheat={openCheat}
        onToolkit={openToolkit}
        activePath={activePath}
        setActivePath={selectPath}
        onReset={reset}
      />
    );
  }

  return (
    <div className="min-h-screen" style={{ background: C.paper, fontFamily: JP, color: C.ink }}>
      <style>{GLOBAL_CSS}</style>
      <a href="#main-content" className="skip-link">本文へ移動</a>
      <div
        className="h-1 w-full"
        style={{
          background:
            "linear-gradient(90deg, " +
            C.red + " 0%, " + C.red + " 33.4%, " +
            C.green + " 33.4%, " + C.green + " 66.7%, " +
            C.purple + " 66.7%, " + C.purple + " 100%)",
        }}
      />
      <div className="mx-auto flex w-full max-w-5xl justify-center gap-10 px-4 py-6 sm:py-10">
        <Sidebar
          lessons={LESSONS}
          progress={progress}
          viewName={view.name}
          currentId={view.name === "lesson" ? view.id : null}
          onOpen={openLesson}
          onCheat={openCheat}
          onToolkit={openToolkit}
          onHome={openHome}
        />
        <main id="main-content" ref={mainRef} tabIndex={-1} aria-label="本文" className="w-full min-w-0 max-w-2xl">
          {body}
        </main>
      </div>
    </div>
  );
}
