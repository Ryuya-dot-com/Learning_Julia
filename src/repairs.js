// 表示、配布、検算で同じ問題文とコードを使う。自由入力はプレビューだけに渡す。
export function repairCode(ex, value) {
  return ex.code.replace("〔?〕", () => value || "〔?〕");
}

export function repairScript(ex, answer = ex.initial) {
  if (answer !== ex.initial && !ex.accept.includes(answer)) {
    throw new Error("配布できるのは教材に登録したコードだけです");
  }
  const header = [
    "# " + ex.q.replaceAll("`", ""),
    "# " + ex.initial + " の箇所を修正し、保存してからもう一度実行しましょう。",
    ...(ex.trials ? ["# rt_data.csv を保存したフォルダで実行します。"] : []),
  ];
  return header.join("\n") + "\n\n" + repairCode(ex, answer) + "\n";
}
