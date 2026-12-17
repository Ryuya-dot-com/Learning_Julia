import { eyePractice } from "../../eyePractice.js";

export default eyePractice({
  id: "eye-samples",
  title: "視線計測の表を整える",
  tag: "視線と瞳孔径を別々に点検し、割合の分母を選ぶ",
  reflection: {
    question: "同じ10点から75%と60%が出た理由を、どう報告しますか？",
    answer: "試行Aで測れた8点に限ると6/8です。欠測2点も分母に入れると6/10です。有効点のうち領域内に入った割合と欠測数を併記し、計測できなかったときにどこを見たかは分からないと伝えます。",
  },
  pages: [
    {
      t: "1行は誰の、いつの記録？",
      b: [
        "「りんご」と聞いたとき、画面のりんごの絵にどれだけ視線が向きましたか。語が聞こえ始めた瞬間を0 msとします。架空の1人が行った2試行A・Bの、片眼の記録です。",
        "関心領域（AOI）は画面の中で注目する範囲です。`target` はりんごの領域内なら1、測れていて領域外なら0。`pupil_mm` は瞳孔径（mm）で、どちらも無効な点は空欄です。視線の位置はすでに領域と照合済みです。",
        "CSVとJuliaの実習ファイルを同じフォルダに保存し、そこでJuliaを起動します。初回は `julia>` で `import Pkg; Pkg.activate(\".\"); Pkg.add([\"CSV\", \"DataFrames\"])` を実行します。次回からは `import Pkg; Pkg.activate(\".\")` で開けます。下の例から順に試すか、`include(\"eye-samples.jl\")` でまとめて実行します。",
      ],
      code: `using CSV, DataFrames, Statistics
eye = CSV.read("gaze-pupil.csv", DataFrame)
@assert allunique(eye, [:id, :trial, :time_ms])
for g in groupby(eye, [:id, :trial])
    @assert g.time_ms == -200:50:1950
end
println([length(unique(eye.id)), length(groupby(eye, [:id, :trial])), nrow(eye)])`,
      out: "[1, 2, 88]",
      a: [
        "参加者1人、2試行、各44点です。50 ms間隔は1秒に20点です。`allunique` で参加者・試行・時刻の組の重複を、次に時刻の順序と抜けを調べました。88点は88人の独立な反復にはなりません。",
      ],
      rNote: "CSVと同じフォルダを作業ディレクトリにします。Rでは空欄をNAとして読み、重複と時刻を確認します。",
      rCode: `eye <- read.csv("gaze-pupil.csv", na.strings = "")
stopifnot(!anyDuplicated(eye[c("id","trial","time_ms")]))
events <- split(eye, list(eye$id, eye$trial), drop = TRUE)
stopifnot(all(vapply(events, function(g) all(g$time_ms == seq(-200,1950,50)), logical(1))))
print(c(length(unique(eye$id)), length(events), nrow(eye)))`,
      readings: [
        {
          author: "Mathôt & Vilotijević（2023）Behavior Research Methods 55, 3055–3077",
          title: "Methods in cognitive pupillometry: Design, preprocessing, and statistical analysis",
          url: "https://doi.org/10.3758/s13428-022-01957-7",
          doi: "10.3758/s13428-022-01957-7",
          guide: "図3の1行は1試行で、セルに時系列が入っています。ここでは1行を1時点にしたとき、何が繰り返し書かれるかを考えます。図8では瞬き、図9では視線の位置を条件ごとに確認できます。",
        },
      ],
      download: {
        path: "data/gaze-pupil.csv",
        label: "実習の表を保存（gaze-pupil.csv）",
      },
    },
    {
      t: "視線が測れた点のうち、何割が領域内？",
      b: [
        "語の開始後500 ms以上、1,000 ms未満の時間帯を選びます。両端を含めると次の区間と1点重なります。",
        "Juliaの `.<=` と `.<` は各時刻を比較し、`.&` は両方を満たす行を選びます。`skipmissing` は指定した列の欠測を除きます。0と1の平均が1の割合になることを使います。",
      ],
      code: `rows = (500 .<= eye.time_ms) .& (eye.time_ms .< 1000)
window = eye[rows, :]
for g in groupby(window, [:id, :trial])
    valid = collect(skipmissing(g.target))
    rate = isempty(valid) ? missing : 100 * mean(valid)
    println(g.trial[1], " ", sum(valid; init = 0), "/", length(valid), " ", rate)
end`,
      out: `A 6/8 75.0
B 6/10 60.0`,
      a: [
        "両試行とも領域内は6点。Aの2点は向きが分からず、領域外と決めつけると6/10になります。有効点に限る場合も、領域によって欠測しやすさが違えば偏りが残ります。",
        "等間隔で測った点の割合は、有効な時間のうち対象を見ていた時間の割合の近似です。連続する1の数は、注視が始まって終わった回数を表しません。",
      ],
      rNote: "データフレーム全体を落とさず、targetだけに対して有効点を選びます。",
      rCode: `win <- subset(eye, time_ms >= 500 & time_ms < 1000)
for (g in split(win, list(win$id, win$trial), drop = TRUE)) {
  valid <- na.omit(g$target)
  rate <- if (length(valid)) 100 * mean(valid) else NA_real_
  print(c(sum(valid), length(valid), rate))
}`,
      fig: {
        src: "figures/eye-samples.svg",
        alt: "500〜950 msに試行Aは領域内6点、外2点、欠測2点。Bは内6点、外4点。",
        cap: "各マスは50 msごとの視線です。? の時刻を確認して、0と区別しましょう。",
      },
    },
    {
      t: "瞳孔径がない行を消すと何を失うか",
      b: ["試行Bの650 msと800 msでは瞳孔径だけが欠測です。表全体の `dropmissing` と、視線の列だけを指定する場合を比較してください。"],
      code: `b = window[window.trial .== "B", :]
both = dropmissing(b)
gaze = dropmissing(b, :target)
println(b.time_ms[ismissing.(b.pupil_mm)])
println(100 .* [mean(both.target), mean(gaze.target)])`,
      out: `[650, 800]
[50.0, 60.0]`,
      a: [
        "両方が測れた行なら4/8、視線だけが必要なら6/10です。二つの測定を同時に使う問いでは、両方が有効という条件にも意味があります。",
        "自分で試すなら、対象時間帯を1,000 ms以上1,500 ms未満に変更してみてください。視線の有効点に限るとAは9/10、Bは5/8になります。",
      ],
      rNote: "complete.casesをどの列に適用するかで分母が変わります。",
      rCode: `b <- subset(win, trial == "B")
print(b$time_ms[is.na(b$pupil_mm)])
print(100 * c(mean(b$target[complete.cases(b)]), mean(b$target, na.rm = TRUE)))`,
      relatedLesson: "reading-times",
    },
  ],
  ex: [
    {
      k: "choice",
      afterPage: "視線が測れた点のうち、何割が領域内？",
      q: "領域内を示す1が6点続きました。記録から直接言えることは？",
      opts: ["6回注視した", "6時点で領域内だった", "語を6回理解した"],
      ans: 1,
      hint: "1行は50 msごとの記録です。",
      why: "注視の回数には、注視の始まりと終わりを決める追加の手順が必要です。",
    },
    {
      k: "fill",
      afterPage: "瞳孔径がない行を消すと何を失うか",
      q: "瞳孔径の欠測に左右されず、視線が測れた行を残すように1行を直しましょう。",
      code: `using DataFrames
d = DataFrame(target = [1, 1, 0, missing], pupil_mm = [3.1, missing, 3.2, 3.2])
gaze = 〔?〕
println(nrow(gaze))`,
      initial: "dropmissing(d)",
      show: "dropmissing(d, :target)",
      accept: ["dropmissing(d, :target)", "dropmissing(d,:target)", "dropmissing(d, [:target])", "dropmissing(d, \"target\")"],
      before: "2",
      after: "3",
      placeholder: "対象の列を指定する式",
      hint: "必要な列はtargetです。",
      why: "2行目には有効な視線があります。4行目は視線の位置が分からないので除きます。",
    },
  ],
});
