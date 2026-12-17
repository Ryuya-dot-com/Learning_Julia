// 本文と配布スクリプトで入力の順番をそろえる。各章は単独でも実行できる。
export function eyePractice(lesson) {
  const { pages, id, title } = lesson;
  pages[0].scripts = [
    ["Julia", "jl", "code"],
    ["R", "R", "rCode"],
  ].map(([label, ext, key]) => ({
    filename: id + "." + ext, label,
    code: "# " + title + "\n" + pages.map(p => "\n# " + p.t + "\n" + p[key] + "\n").join(""),
  }));
  return lesson;
}
