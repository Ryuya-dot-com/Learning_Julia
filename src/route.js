// URLハッシュと画面状態(home / cheat / toolkit / lesson / study / report)の相互変換。
// スキップリンク(#main-content)は画面遷移ではないため null を返して無視する。

export function parseHashRoute(hash, lessons, paths = []) {
  const raw = String(hash || "").replace(/^#/, "").trim();
  if (!raw) return { name: "home" };
  if (raw === "main-content") return null;
  if (raw === "study/rt") return { name: "study" };
  if (raw === "study/report") return { name: "report" };
  if (raw === "cheat") return { name: "cheat" };
  if (raw === "why-julia" || raw === "toolkit/why") return { name: "toolkit", tab: "why" };
  if (raw === "toolkit" || raw === "toolkit/rosetta") return { name: "toolkit", tab: "rosetta" };
  if (raw === "toolkit/recipes") return { name: "toolkit", tab: "recipes" };

  const recipe = /^toolkit\/recipes\/([a-z0-9-]+)$/.exec(raw);
  if (recipe) return { name: "toolkit", tab: "recipes", recipeId: recipe[1] };

  const parts = raw.split("/");
  if (parts[0] === "course" && parts.length === 2) {
    const path = paths.find((p) => p.id === parts[1] && Array.isArray(p.lessonIds));
    return path ? { name: "home", pathId: path.id } : { name: "home" };
  }
  if (parts[0] === "lesson" && parts[1]) {
    let id = "";
    try {
      id = decodeURIComponent(parts[1]);
    } catch {
      return { name: "home" };
    }
    if (!Array.isArray(lessons) || !lessons.some((l) => l.id === id)) {
      return { name: "home" };
    }
    const rawStep = parts[2];
    const step = rawStep && /^[1-9]\d*$/.test(rawStep) ? Number(rawStep) : 1;
    return { name: "lesson", id, step };
  }
  return { name: "home" };
}

export function formatHashRoute(view) {
  if (!view || view.name === "home") return view?.pathId ? "#course/" + view.pathId : "";
  if (view.name === "study") return "#study/rt";
  if (view.name === "report") return "#study/report";
  if (view.name === "cheat") return "#cheat";
  if (view.name === "toolkit") {
    if (view.tab === "why") return "#why-julia";
    if (view.tab === "recipes" && view.recipeId) return "#toolkit/recipes/" + encodeURIComponent(view.recipeId);
    return view.tab === "recipes" ? "#toolkit/recipes" : "#toolkit";
  }
  if (view.name === "lesson" && view.id) {
    const step = Number.isInteger(view.step) && view.step > 1 ? `/${view.step}` : "";
    return `#lesson/${encodeURIComponent(view.id)}${step}`;
  }
  return "";
}
