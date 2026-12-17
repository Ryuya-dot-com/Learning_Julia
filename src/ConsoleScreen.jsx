import { useId, useState } from "react";
import { T } from "./components.jsx";
import { C } from "./theme.js";
import { consoleScreens } from "./data/consoleScreens.js";

export default function ConsoleScreen({ name }) {
  const [expanded, setExpanded] = useState(false);
  const id = useId();
  const { width, height, alt, caption } = consoleScreens[name];
  const label = consoleScreens[name].label || (name.startsWith("r-") ? "Rのコンソール" : "Juliaの対話画面");

  return (
    <figure className="my-4 min-w-0 rounded-xl border bg-white p-3 text-sm" style={{ borderColor: C.line, color: C.body }}>
      <div className="flex flex-wrap items-center justify-between gap-x-3">
        <span className="font-bold">{label}</span>
        <button type="button" className="min-h-11 text-left font-bold underline"
          aria-controls={id} aria-label={label + (expanded ? "を元の大きさに戻す" : "を拡大する")}
          style={{ color: C.purpleDeep }} onClick={() => setExpanded(!expanded)}>
          {expanded ? "元の大きさに戻す" : "画像を拡大"}
        </button>
      </div>
      {expanded && <p className="mb-2 text-xs leading-5">画像を左右に動かせます。キーボードでは画像に移動し、左右の矢印キーを使います。</p>}
      <div id={id} role={expanded ? "region" : undefined} aria-label={expanded ? label + "の拡大画像" : undefined}
        tabIndex={expanded ? 0 : undefined} className="overflow-x-auto rounded-md">
        <img src={import.meta.env.BASE_URL + "screens/" + name + ".png"} alt={alt} width={width} height={height}
          loading="lazy" decoding="async" className="mx-auto block h-auto"
          style={expanded ? { width: Math.round(width * 1.4), maxWidth: "none" } : { maxWidth: "100%" }} />
      </div>
      <figcaption className="mt-2 leading-6"><T>{caption}</T></figcaption>
    </figure>
  );
}
