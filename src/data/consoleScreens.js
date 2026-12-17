// JupyterLabのターミナルで撮影したJulia、R、Quartoの実行画面。サイズはPNGの原寸。
export const consoleScreens = {
  "julia-types": {
    width: 583, height: 430,
    alt: "Juliaのlateに小数の40.0とマイナス10.0を渡す。返り値は40.0と0で、型はFloat64とInt64。",
    caption: "どちらの入力も小数です。`late(-10.0)` は、式の最後に書いた整数の `0` を返します。",
  },
  "r-types": {
    width: 562, height: 411,
    alt: "Rで同じ遅れを計算すると40と0になり、どちらもdouble。0Lはinteger。",
    caption: "Rの画面には `40` と `0` と表示されています。`typeof` で調べると両方とも `double` です。",
  },
  "julia-inference": {
    width: 550, height: 539,
    alt: "Juliaでlateの型推論を表示。引数dはFloat64。BodyにはFloat64とInt64の2つの候補が並ぶ。",
    caption: "`d::Float64` が入力の型です。その下の `Body::UNION{FLOAT64, INT64}` が、返り値にあり得る型を示します。",
  },
  "julia-inference-fixed": {
    width: 550, height: 595,
    alt: "Juliaでdelayの型推論を表示。引数dはFloat64で、BodyもFloat64の1つだけ。",
    caption: "`Body::Float64` に注目します。`zero(d)` を返す場合も `Float64` と分かります。",
  },
  "julia-dispatch": {
    width: 649, height: 524,
    alt: "Juliaでgapのメソッドを2つ追加。反応時間が配列なら差は10と40、基準が配列なら40とマイナス10。メソッドは全部で3つ。",
    caption: "定義を加えるたびに `2 methods`、`3 methods` と数が増えます。最後の `3` は `length(methods(gap))` の結果です。",
  },
  "r-dispatch": {
    width: 494, height: 249,
    alt: "Rでgapを定義し、2回の試行と1つの基準、1回の試行と2つの基準の順に比較。結果は10と40、40とマイナス10。",
    caption: "Rの出力で行頭の `[1]` は、先頭の要素から表示している印です。差はその右に並ぶ2つの数です。",
  },
  "julia-loop": {
    width: 717, height: 438,
    alt: "Juliaで数値の配列を用意し、eachindexで要素を順に1000で割る。先頭の反応時間は0.5125秒。",
    caption: "内側の `end` は `for` を、外側の `end` は関数を閉じます。`return out` はすべての換算を終えてから実行します。",
  },
  "r-loop": {
    width: 629, height: 399,
    alt: "Rでnumericとseq_alongを使い、5個の反応時間を秒に直す。最初の0.5125から最後の0.5504までJuliaと同じ値。",
    caption: "`return(out)` はループの閉じかっこ `}` の後です。5個すべてを入れたベクトルが返ります。",
  },
  "julia-loop-time": {
    width: 815, height: 462,
    alt: "5万件の換算結果が一致。BenchmarkToolsで計測した最小値はループが7.445マイクロ秒、ドット記法が7.444マイクロ秒で、どちらも400.06 KiBを確保。",
    caption: "上の `seconds_loop` は7.445 μs、下の `seconds_dot` は7.444 μsでした。この小さな差から、どちらが速いかは決められません。",
  },
  "julia-share": {
    width: 748, height: 513,
    alt: "Juliaで work = rt として work の先頭を500.0に変更。両方の先頭が500.0になり、rt の平均は517.1。",
    caption: "上から順に `work[1]`、`rt[1]`、`rt` の平均です。先頭の値は両方とも `500.0` です。",
  },
  "r-share": {
    width: 697, height: 361,
    alt: "Rで work に代入後、先頭を500に変更。rt の先頭は512.5、平均は519.6のまま。",
    caption: "Rの数値ベクトルでは `work[1]` だけが変わりました。`rt[1]` は `512.5` のままです。",
  },
  "julia-copy": {
    width: 748, height: 513,
    alt: "Juliaで copy(rt) を使うと work の先頭は500.0、rt の先頭は512.5、rt の平均は519.6。",
    caption: "`copy` を使った後、2つの先頭の値は `500.0` と `512.5` に分かれました。",
  },
  "julia-copy-column": {
    width: 718, height: 506,
    alt: "Juliaで表からコピーした配列を秒に換算。df.rt の先頭は512.5ミリ秒、seconds の先頭は0.5125秒。",
    caption: "上の `512.5` は表の列、下の `0.5125` は作業用の配列から取り出した値です。",
  },
  "r-copy-column": {
    width: 571, height: 287,
    alt: "Rで反応時間の列を1000で割り、df$rt の先頭が512.5、seconds の先頭が0.5125と確かめた画面。",
    caption: "`df$rt` にはミリ秒、`seconds` には秒で同じ試行の反応時間が入っています。",
  },
  "julia-jit": {
    width: 1006, height: 476,
    alt: "Juliaで平均を2回計算。いずれも519.6で、初回は0.033827秒のうち99.91%がコンパイル、次は0.000015秒。",
    caption: "この例では1回目が `0.033827` 秒、2回目が `0.000015` 秒でした。どちらの答えも `519.6` です。",
  },
  "r-jit": {
    width: 702, height: 497,
    alt: "Rで同じ平均を2回計算。elapsed列は0秒と0.003秒で、保存した平均はどちらも519.6。",
    caption: "`elapsed` は経過時間、`avg` は平均反応時間です。短い処理では、2回目の表示のほうが大きくなることもあります。",
  },
  "julia-jit-types": {
    width: 999, height: 640,
    alt: "Juliaで小数、整数、整数の順に配列を渡す。答えはすべて520.0。最初の整数の計測だけコンパイル時間が表示される。",
    caption: "3行の `@time` を見比べます。`99.64% compilation time` と表示されたのは、初めて `whole` を渡したときです。",
  },
  "julia-calc": {
    width: 630, height: 225,
    alt: "Juliaの対話画面で1 + 1を実行。次の行に2と表示され、再びjulia>で入力を待っている。",
    caption: "入力するのは `1 + 1` だけです。`2` が答えで、その下の `julia>` は次の入力を待つ印です。",
  },
  "r-calc": {
    width: 630, height: 191,
    alt: "Rのコンソールで1 + 1を実行。結果の行に [1] 2 と表示されている。",
    caption: "Rの `[1]` は、この行が結果の1番目の要素から始まるという印です。計算の答えは右の `2` です。",
  },
  "julia-start": {
    width: 874, height: 492,
    alt: "ターミナルでjuliaを起動し、Julia 1.12.6のロゴの下で1 + 1を計算して2を得た画面。",
    caption: "最初の行ではターミナルに `julia` と入力します。ロゴの下で `julia>` に変わったら、計算式を入力できます。色やバージョン番号は環境によって変わります。",
  },
  "r-start": {
    width: 686, height: 260,
    alt: "ターミナルでRを起動し、R.version.stringでR 4.6.1と確認してから、1 + 1を計算した画面。",
    caption: "`$` はターミナル、`>` はRの入力待ちです。RStudioでコンソールが開いているときは、そこに直接 `1 + 1` と入力できます。",
  },
  "julia-pkg": {
    width: 682, height: 234,
    alt: "Juliaで1 + 1を計算したあと、入力待ちの印がjulia>から (@v1.12) pkg> に切り替わった画面。",
    caption: "`]` を押すと、その場で末尾が `pkg>` に変わります。先頭のかっこは使用中の環境です。ここで `add Pluto` を入力します。",
  },
  "julia-project": {
    width: 657, height: 318,
    alt: "Juliaの対話画面。isfile で report.qmd を確認すると true になり、using Pkg と Pkg.instantiate() の実行後に julia> に戻っている。",
    caption: "`true` は原稿が今のフォルダにある印です。パッケージがすでにそろっていれば、`Pkg.instantiate()` の後に何も表示されず、そのまま `julia>` に戻ることもあります。",
  },
  "quarto-render": {
    label: "Quartoの実行画面",
    width: 832, height: 1028,
    alt: "ターミナルで quarto render report.qmd --to html を実行。4つのコードの区画を処理し、末尾に Output created: report.html と表示されている。",
    caption: "入力するのは先頭の `$` の右側だけです。`Running [1/4]` から `[4/4]` まで進み、下のほうに `Output created: report.html` と出たら完成です。",
  },
  "julia-csv": {
    width: 680, height: 592,
    alt: "JuliaでCSVを読み込み、P01の最初の3試行を表示。表全体のsizeは (12, 4)。",
    caption: "先頭の `3×4` は取り出した3行の大きさです。最後に `size(df)` を入力すると、元の表は12行4列だと確かめられます。",
  },
  "r-csv": {
    width: 607, height: 343,
    alt: "Rで同じCSVを読み込み、headでP01の3試行を表示。dimの出力は [1] 12 4。",
    caption: "`dim(df)` の答えは `12 4` です。先頭の `[1]` は行数に含めません。どちらの言語でも1行目の反応時間は512.5ミリ秒です。",
  },
  "julia-mean": {
    width: 760, height: 519,
    alt: "Juliaのgroupbyとcombineで全12試行を集計。rt_mean列は一致507.933、不一致590.583。",
    caption: "結果は1条件につき1行です。`rt_mean` の列を上から読むと、一致、不一致の順に平均反応時間が並んでいます。",
  },
  "r-mean": {
    width: 670, height: 263,
    alt: "Rのaggregateで全12試行を集計。rt列は一致507.9333、不一致590.5833。",
    caption: "Rの `rt` とJuliaの `rt_mean` は、同じ12試行から求めた平均です。表示する小数の桁数が違うので、条件名をそろえて小数第3位まで比べましょう。",
  },
  "julia-report": {
    width: 545, height: 454,
    alt: "Juliaでincludeを実行。正解10試行でpairedが80.08、全12試行で82.65。",
    caption: "`include` でファイルを実行すると、正解のみ、全試行の順に結果が出ます。`paired` は一人ひとりの差の平均です。",
  },
  "r-connect": {
    width: 637, height: 293,
    alt: "Rでconnect.Rを実行し、juliaSetupOk()がTRUE、juliaCallで3つの数の合計が6と表示された画面。",
    caption: "`Starting Julia ...` はJuliaの起動中です。`>` に戻ったらRのコードを続けます。`TRUE` が接続の確認、`6` がJuliaから戻った答えです。",
  },
  "r-gaps": {
    width: 764, height: 358,
    alt: "Rからrt.jlを読み込み、Juliaで計算した3人の差55.05、80.65、104.55と、Rで平均した80.08を表示。",
    caption: "`juliaCall` の答えを `gaps` に代入しています。代入した行で何も表示されなくても、`round(gaps, 2)` で3人の差を表示できます。",
  },
  "r-run": {
    width: 632, height: 318,
    alt: "Rでrun.Rを実行し、正解10試行と全12試行の結果からpaired列の80.08と82.65を取り出した画面。",
    caption: "右端の `paired` 列を取り出したのが下の2つの値です。`correct` と `all` で参加者の数は変わりません。",
  },
  "r-report": {
    width: 545, height: 444,
    alt: "Rでsourceを実行。正解10試行でpairedが80.08、全12試行で82.65。",
    caption: "Rのコンソールでは、CSVとコードを保存したフォルダで `source(\"rt-study.R\")` と入力します。`paired` の値をJuliaと比べてみましょう。",
  },
  ...Object.fromEntries(["julia", "r"].flatMap((language) => ["correct", "all"].map((rule) => {
    const label = language === "julia" ? "Julia" : "R";
    const sample = rule === "correct" ? "正解10試行" : "全12試行";
    return [`${language}-${rule}`, {
      width: language === "julia" ? 774 : 598,
      height: language === "julia" ? 638 : 416,
      alt: `${label}で${sample}から得た3人分の差を入力し、平均、標準偏差、標準化した平均差、両側p値、95%信頼区間を計算した画面。`,
      caption: "最初の2つの数が平均と標準偏差です。最後の2つの数は、平均差の95%信頼区間の下限と上限です。",
    }];
  }))),
};
