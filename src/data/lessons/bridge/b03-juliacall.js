// 連携3　RからJuliaへ
export default {
  id: "r-to-julia",
  title: "RからJuliaを呼んで結果を受け取る",
  tag: "JuliaConnectoRで反応時間の差を計算し、Rで確かめる",
  reflection: {
    question: "RとJuliaで計算結果が違ったら、どこから確認しますか？",
    answer: "両方で同じ試行を使ったか、参加者の並び順と引き算の向きが同じかを確かめます。次に、欠損の位置や型、丸める前の値を比べます。",
  },
  pages: [
    {
      t: "いつものRから、計算の一部をJuliaに頼む",
      b: [
        "RでCSVを読み込んだあと、Juliaに書いた関数を使い、その答えをRの `mean()` で平均できるでしょうか。3人の反応時間を使って、Rから値を渡し、Juliaの答えをRに戻してみましょう。",
        "**Rで準備**　参加者ごとに、文字の意味とインクの色が一致するときと、不一致のときの平均反応時間を求めます。",
        "**Juliaで計算**　Rから2列を受け取り、同じ参加者の中で「不一致 − 一致」を計算します。**Rで確認**　3人分の差を受け取り、Rの引き算と一致するか調べます。",
        "この画面では実行例を読めます。手元で動かすにはRとJuliaの両方が必要です。RStudioのコンソールでも試せます。Rのパッケージ `JuliaConnectoR` を使い、まず短い計算で接続を確認しましょう。",
        "反応時間の研究実習で `Rscript` を使う例は、Rだけで計算が完結します。ここでは、Rから同じPC上のJuliaを起動して関数を呼びます。",
      ],
      download: { path: "templates/r-to-julia.zip", label: "RからJuliaを呼ぶ実習一式を保存（ZIP）" },
    },
    {
      t: "Rのコンソールで準備する",
      b: [
        "ZIPを展開して、新しいRセッションを開きます。RStudioでは「Session → Set Working Directory → Choose Directory」で `run.R` があるフォルダを選びます。",
        "以降、入力先はRのコンソールです。`>` は入力待ちの印です。まず `file.exists(\"run.R\")` が `TRUE` になるか確かめます。`FALSE` なら `getwd()` と `list.files()` でフォルダとファイル名を確認してください。",
        "初回だけ、インターネットに接続して次の1行を実行します。パッケージ名の末尾は大文字の `R` です。",
      ],
      lang: "R",
      code: `install.packages("JuliaConnectoR")`,
      a: [
        "すでに導入済みなら次へ進みます。Juliaをまだインストールしていない方は「Juliaを手元に入れる」で準備しましょう。",
      ],
    },
    {
      t: "RからJuliaに3つの数を渡す",
      b: [
        "まずは `1 + 2 + 3` を試しましょう。`source` はファイルに書いたRのコードを実行します。`connect.R` はパッケージを読み込み、配布した設定ファイルを使ってJuliaに接続します。初回は準備に時間がかかることがあります。",
        "`juliaSetupOk()` は接続できれば `TRUE` を返します。`juliaCall` の最初の引数はJuliaの関数名、次が渡す値です。ここでは `sum` にRの数値ベクトルを渡します。",
      ],
      lang: "R", screen: "connect",
      code: `source("connect.R")
juliaSetupOk()
juliaCall("sum", c(1, 2, 3))`,
      out: `[1] TRUE
[1] 6`,
      a: [
        "`[1] 6` が出れば、Juliaの合計がRに戻りました。入力待ちの印は引き続きRの `>` です。このまま次の例へ進みます。",
        "Juliaが見つからない場合はRで `Sys.which(\"julia\")` を確認します。空の場合は、Juliaの対話画面で `Sys.BINDIR` を調べ、その場所をRの `JULIA_BINDIR` に指定します。書き方はZIP内のREADMEにあります。",
      ],
    },
    {
      t: "Juliaの関数が受け取る2列を読む",
      b: [
        "`rt.jl` をテキストエディタで開きます。次はファイルにあるJuliaの関数です。ここでは読むだけで、Rのコンソールには貼り付けません。",
        "`cong` は一致、`incong` は不一致の平均反応時間です。単位はミリ秒です。どちらもP01、P02、P03の順に並べます。",
      ],
      code: `function rt_gaps(cong, incong)
    length(cong) == length(incong) || error("参加者の数が一致しません")
    return incong .- cong
end`,
      a: [
        "`length` で長さを調べ、違っていれば計算を止めます。`.-` は対応する要素どうしの引き算です。Rのベクトルで書くと `incong - cong` です。",
        "長さが同じでも、片方だけ並べ替えると別の人の値を引いてしまいます。Rで同じ表の2列を取り出すと参加者の順番をそろえられます。",
      ],
    },
    {
      t: "Juliaから戻った差をRで平均する",
      b: [
        "正解した試行だけで計算した2列です。P01の差は `560.40 − 505.35` です。いくつになるか予想してみましょう。",
        "Rで `normalizePath` を使ってファイルの場所を求め、Juliaの `include` に渡して `rt.jl` を読み込みます。次に `rt_gaps` に2列を渡します。戻ってきた値をRの変数 `gaps` に入れます。",
      ],
      lang: "R", screen: "gaps",
      code: `juliaCall("include", normalizePath("rt.jl"))
cong <- c(505.35, 525.90, 479.80)
incong <- c(560.40, 606.55, 584.35)
gaps <- juliaCall("rt_gaps", cong, incong)
round(gaps, 2)
round(mean(gaps), 2)`,
      out: `[1]  55.05  80.65 104.55
[1] 80.08`,
      a: [
        "最初の数がP01の55.05ミリ秒です。最後の2行はRの関数です。`mean(gaps)` は丸める前の3人分の差を平均し、`round` が表示用に小数第2位まで丸めます。",
        "`isTRUE(all.equal(gaps, incong - cong))` をRで実行してみましょう。`TRUE` なら、ごく小さな計算誤差を考慮した上でRの引き算と一致しています。",
      ],
    },
    {
      t: "CSVから正解のみと全試行をまとめて計算する",
      b: [
        "今度は `rt_data.csv` の12行から始めます。1行は1試行です。`run.R` は接続の準備と関数の読み込みも行うので、新しいRセッションでも同じフォルダから実行できます。",
        "Rの `tapply` が参加者と条件の組ごとに平均を求めます。次にJuliaで参加者ごとの差を計算し、Rの結果と照合します。表の最後の列 `paired` はその差の平均です。",
      ],
      lang: "R", screen: "run",
      code: `source("run.R")
round(results[, "paired"], 2)`,
      out: `         n   P01   P02    P03 paired
correct 10 55.05 80.65 104.55  80.08
all     12 75.50 80.65  91.80  82.65
correct     all
  80.08   82.65`,
      a: [
        "`correct` は正解のみ、`all` は誤答も含む全試行です。`n` は試行数です。人数はどちらも3人です。P02は全問正解なので差が変わりません。",
        "どちらの行も、1人ずつ同じ重みで平均しています。`results[, \"paired\"]` はRで全行の `paired` 列を取り出す書き方です。この結果をQuartoのHTMLレポートとも比べてみましょう。",
      ],
      reportGuide: true,
    },
    {
      t: "欠損の位置を確かめて接続を閉じる",
      b: [
        "型変換で欠損が消えていないかを確かめます。Juliaの `identity` は渡された値をそのまま返す関数です。2番目だけ欠損の短いベクトルを往復させてみましょう。",
      ],
      lang: "R",
      code: `x <- c(10, NA_real_, 30)
back <- juliaCall("identity", x)
back
identical(is.na(x), is.na(back))
stopJulia()`,
      out: `[1] 10 NA 30
[1] TRUE`,
      a: [
        "2番目に `NA` が残りました。`run.R` では欠損があると計算を止めます。実際の研究では、どの試行を除くかを先に決めましょう。カテゴリを表す `factor` では水準の順序も確認します。",
        "`stopJulia()` はJuliaとの接続を閉じます。Rに受け取った `results` は引き続き使えます。再接続するときは `source(\"connect.R\")` から始めます。",
        "小さな表では、計算よりJuliaの起動やデータの受け渡しに時間がかかることがあります。接続後も、初めて渡す型に合わせてJuliaがJITコンパイルする場合があります。",
        "1回だけの分析なら、新しいRで `system.time(source(\"run.R\"))` を試し、接続やRでの検算も含めて測ります。繰り返す場合は、接続を閉じる前に `system.time(compare_rt(df, ids))` を数回試します。両者は測る範囲が違うため、時間の差をすべてコンパイルのせいにはできません。",
      ],
    },
    {
      t: "JuliaCallを使っている研究室では",
      optional: true,
      b: [
        "`JuliaCall` と `JuliaConnectoR` は別のRパッケージです。ここからは、すでにJuliaCallを使っている人向けの読み替えです。実習のZIPはJuliaConnectoR用です。",
        "JuliaCallはRのプロセス内でJuliaを動かします。準備済みの新しいRセッションで、`julia_setup()` を一度実行します。関数を呼ぶときは下線のある `julia_call`、Juliaの式を実行するときは `julia_eval` です。",
      ],
      lang: "R",
      code: `library(JuliaCall)
julia_setup()
julia_eval("string(VERSION)")
julia_call("sum", c(1, 2, 3))`,
      fig: {
        src: "figures/juliacall-r-entry-workflow.svg",
        alt: "JuliaCallでRからJuliaの関数を呼び、計算結果をRで受け取る順序",
        cap: "JuliaCallで研究用の環境を選ぶ例です。フォルダ名は `julia_assign` で値として渡し、Juliaの `Pkg.activate` で環境を選びます。",
      },
      a: [
        "RからJuliaを呼ぶ例と、JuliaからRを呼ぶ `RCall` の例では、最初に開く言語が異なります。手元のスクリプトのどちらを起点にしたいかで選びましょう。",
      ],
    },
  ],
  ex: [
    {
      k: "choice", afterPage: "いつものRから、計算の一部をJuliaに頼む",
      q: "Rでデータを読み、Juliaの関数で差を求め、いつものRの図に結果を使いたいとき、どんな順番にしますか？",
      opts: ["RからJuliaを呼び、戻った数値をRで使う", "JuliaからRを起動し、Rから再びJuliaを起動して1行ずつ渡す", "図から数値を読み取って、両方の元データを上書きする"],
      ans: 0,
      why: "Rでデータをそろえて必要な値をまとめて渡すと、Juliaが返した値をそのままRのコードで使えます。",
      hint: "データを読み、最後に図を描くのはどちらの言語でしょうか。",
    },
    {
      k: "fill", afterPage: "RからJuliaに3つの数を渡す",
      q: "JuliaConnectoRでJuliaの関数を呼び出します。Rの関数名を大文字と小文字に注意して入力してください。",
      code: '〔?〕("sum", c(1, 2, 3))',
      accept: ["juliaCall", "JuliaConnectoR::juliaCall"],
      show: "juliaCall",
      why: "`juliaCall` の最初の引数にJuliaの関数名を文字列で渡します。`juliaSetupOk` は接続の確認に使います。",
      hint: "`julia` に「呼ぶ」を意味する英単語を続けます。後半の先頭が大文字です。",
      placeholder: "関数名",
    },
    {
      k: "choice", afterPage: "Juliaから戻った差をRで平均する",
      q: "一致の列だけを反応時間の小さい順に並べ替えてから、Juliaで差を求めました。両列は同じ長さです。何を確かめますか？",
      opts: ["同じ位置に同じ人の記録が並んでいるか", "どちらの列も小数第2位で丸めてから引き算したか", "両方の列を別々に並べ替えれば同じ人の記録になるか"],
      ans: 0,
      why: "`.-` は同じ位置の数値を引きます。参加者のIDで対応をそろえてから、同じ表の2列を取り出します。",
      hint: "1番目の値がどちらもP01のものか考えましょう。",
    },
    {
      k: "tf", afterPage: "欠損の位置を確かめて接続を閉じる",
      q: "RからJuliaを使うとき、次の読み方や操作は正しいでしょうか？",
      items: [
        { s: "Juliaの関数の実行時間だけを測れば、Rだけで行うときより全体が速くなったか判断できる", a: false, why: "最初の起動や、両言語の間で値を渡す時間もかかります。" },
        { s: "`results` の `n` が10から12に変わっても、参加者はどちらも3人である", a: true, why: "`n` は試行数です。誤答を含めるとP01とP03の試行が1件ずつ増えます。" },
        { s: "欠損のある列では、短い例でRに戻った値の長さと欠損の位置を確認する", a: true, why: "計算の前に、型変換や受け渡しで記録が変わっていないかを調べられます。" },
      ],
      hint: "計算以外の時間、表の1行の意味、欠損の位置に注目します。",
    },
  ],
};
