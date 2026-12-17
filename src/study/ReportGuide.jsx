import { useEffect, useRef } from "react";
import { CodeBlock, T } from "../components.jsx";
import ConsoleScreen from "../ConsoleScreen.jsx";
import { C } from "../theme.js";
import "./study.css";

const base = import.meta.env.BASE_URL + "templates/rt-report";
const render = "quarto render report.qmd --to html";

function Step({ title, children }) {
  return (
    <section className="mt-4 space-y-3 rounded-2xl border bg-white p-4 sm:p-6" style={{ borderColor: C.line }}>
      <h2 className="text-lg font-bold">{title}</h2>
      {children}
    </section>
  );
}

export default function ReportGuide({ onHome, rule }) {
  const heading = useRef(null);
  useEffect(() => { heading.current.focus({ preventScroll: true }); }, []);

  return (
    <article className="rt-study [overflow-wrap:anywhere]">
      <button type="button" className="mb-3 min-h-11 text-sm font-bold" style={{ color: C.purpleDeep }} onClick={onHome}>
        ← レッスン一覧
      </button>
      <h1 ref={heading} tabIndex={-1} className="mb-3 text-2xl font-bold [text-wrap:balance]">JuliaとQuartoでHTMLレポートを作る</h1>
      <p>誤答を集計に含めたら、誰の結果が変わるでしょうか。文字とインクの色が違うときに何ミリ秒余計にかかったか、3人の記録を比べます。</p>
      <div className="mt-4 rounded-xl p-4" style={{ background: C.greenSoft }}>
        <h2 className="font-bold">まずはブラウザで読んでみる</h2>
        <a href={base + ".html"} target="_blank" rel="noopener noreferrer">完成したHTMLを開く（新しいタブ）↗</a>
        <p>表の「差」が一番大きい人を探し、図の一番上の点と照らし合わせましょう。表のすぐ上にある「参加者別の表を作る」を開くと、計算結果を表にしたコードも読めます。</p>
        {rule && <p className="mt-3 font-bold">{rule === "all"
          ? "研究実習では全試行を選びました。完成例は正解のみです。手順4で全試行に切り替えられます。"
          : "研究実習で選んだ「正解試行のみ」と同じ条件です。"} 自分で書いた文章は引き継がれません。</p>}
      </div>

      <Step title="1　原稿とデータを用意する">
        <p><T>Quartoは、文章とコードを一緒に書いた原稿（`.qmd`）からレポートを作る道具です。Juliaでコードを実行し、結果を埋め込んで読み物に仕上げる操作を**レンダリング**と呼びます。</T></p>
        <a href={base + ".zip"} download>実習ファイル一式（ZIP）を保存 ↓</a>
        <p><T>手元で作り直すにはJuliaとQuartoの両方が必要です。ZIPを展開し、`report.qmd` と `rt_data.csv` が並ぶ `rt-report` フォルダでターミナルを開きます。VS Codeなら「ファイル」からこのフォルダを開き、「ターミナル」から「新しいターミナル」を選びます。</T></p>
        <details>
          <summary>JuliaとQuartoの準備を確認する</summary>
          <p>ターミナルで1行ずつ実行します。両方のバージョン番号が表示されれば準備完了です。ここではJulia 1.12.6とQuarto 1.7.33を使っています。</p>
          <CodeBlock lang="ターミナル" code={"julia --version\nquarto --version"} />
          <p>コマンドが見つからない場合は、該当するソフトをインストールし、ターミナルを開き直します。</p>
          <div className="flex flex-wrap gap-x-5">
            <a href="#lesson/local-environment">Juliaの導入手順</a>
            <a href="https://quarto.org/docs/get-started/" target="_blank" rel="noopener noreferrer">Quartoのダウンロード ↗</a>
          </div>
        </details>
      </Step>

      <Step title="2　この研究で使うパッケージをそろえる">
        <p><T>Juliaに機能を加えるひとまとまりのプログラムがパッケージです。ターミナルで次の行を実行します。`.` は今いるフォルダを指し、`--project=.` でここの環境を選びます。</T></p>
        <CodeBlock lang="ターミナル" code="julia --project=." />
        <p><T>入力待ちの印が `julia&gt;` に変わったら、まず原稿が見つかるか調べます。`false` なら `exit()` で戻り、手順1のフォルダを開き直しましょう。</T></p>
        <CodeBlock code={'isfile("report.qmd")'} output="true" />
        <p><T>次の2行も `julia&gt;` で実行します。`Pkg` はパッケージを管理する道具です。`Project.toml` に使うパッケージの名前、`Manifest.toml` にそれらが必要とするパッケージも含めたバージョンが記録されています。`instantiate` はこの記録に沿って足りないものを用意します。</T></p>
        <CodeBlock code={"using Pkg\nPkg.instantiate()"} />
        <p><T>初回はインターネットに接続してください。図を描くためのパッケージも用意するので、10分以上かかることがあります。`Precompiling` は、次から速く読み込めるように準備している合図です。エラーがなく `julia&gt;` に戻るまで待ちます。</T></p>
        <ConsoleScreen name="julia-project" />
        <details>
          <summary>自分の研究でパッケージを追加・更新するには？</summary>
          <p><T>ここは別の練習です。新しい空のフォルダで `julia --project=.` を起動します。`julia&gt;` で次を実行すると、その研究で使うパッケージとして2つが登録されます。</T></p>
          <CodeBlock code={'using Pkg\nPkg.add(["CSV", "DataFrames"])\nPkg.status()'} />
          <p><T>`Pkg.status()` で名前と版を確認します。`]` を押して `pkg&gt;` に切り替えた場合は `add CSV DataFrames` と書けます。空行でBackspaceを押すと戻れます。</T></p>
          <p><T>更新を試すなら、先に2つの設定ファイルを保存し、コピーした研究フォルダで `Pkg.update("CSV")` を実行します。ほかのパッケージの版も変わることがあるので、Juliaを起動し直して結果を比べましょう。配布例を再現する手順では追加も更新も不要です。</T></p>
          <a href="#lesson/reproducible-research-project/2">研究ごとに環境を分ける方法を読む →</a>
        </details>
        <details>
          <summary>Rの install.packages、library、renv と比べる</summary>
          <p><T>`install.packages("readr")` のようにパッケージを導入する操作に近いのが `Pkg.add("CSV")` です。Juliaでは同時に、今のプロジェクトに登録します。使用時に `library()` で読み込む操作には `using`、`renv::restore()` で記録済みの環境をそろえる操作には `Pkg.instantiate()` が対応します。</T></p>
        </details>
      </Step>

      <Step title="3　JuliaでCSVの行数を確かめる">
        <p><T>同じ `julia&gt;` で次を実行します。`using` は今開いているJuliaでパッケージの機能を使えるようにします。`CSV.read` でファイルを読み、行と列を持つ表 `DataFrame` として `df` に入れます。</T></p>
        <CodeBlock code={'using CSV, DataFrames\ndf = CSV.read("rt_data.csv", DataFrame);\nsize(df)'} output="(12, 4)" />
        <p><T>1行が1回の回答です。12試行に、参加者 `id`、条件 `cond`、反応時間 `rt`（ミリ秒）、正誤 `correct` の4列があります。行末の `;` は表全体の表示を抑えます。</T></p>
        <details>
          <summary>JuliaとRの実行画面で最初の3行を比べる</summary>
          <ConsoleScreen name="julia-csv" />
          <ConsoleScreen name="r-csv" />
        </details>
        <details>
          <summary>パッケージやCSVが見つからないとき</summary>
          <p><T>`Package CSV not found` なら `Base.active_project()` で `rt-report` 内の `Project.toml` を使っているか確認します。違う場合は `exit()` で戻り手順2からやり直します。ファイルが見つからない場合は `pwd()` で今の場所、`readdir()` でCSVの名前を確かめます。</T></p>
        </details>
      </Step>

      <Step title="4　HTMLを作り、誤答を含めて作り直す">
        <p><T>`julia&gt;` で `exit()` を実行します。ターミナルに戻ったら、次の1行を実行します。初回はQuartoがJuliaを動かすための準備にも時間がかかります。</T></p>
        <CodeBlock lang="ターミナル" code={render} />
        <ConsoleScreen name="quarto-render" />
        <details>
          <summary>Rのコンソールからレンダリングするには？</summary>
          <p><T>同じ操作をRから始めることもできます。手順1〜3で準備した `rt-report` フォルダをRの作業ディレクトリにします。Rのパッケージ `quarto` をまだ使ったことがなければ、初回だけ `install.packages("quarto")` を実行します。Quarto本体も必要です。</T></p>
          <CodeBlock lang="R" code={'stopifnot(file.exists("report.qmd"))\nquarto::quarto_render("report.qmd", output_format = "html")'} />
          <p><T>1行目は原稿が見つからないときに止める確認です。2行目でRからQuartoを起動します。計算は原稿内のJuliaが行うので、Rで作った変数やJuliaConnectoRの接続は不要です。原稿を編集した後も同じ2行を使えます。</T></p>
          <a href="https://quarto-dev.github.io/quarto-r/reference/quarto_render.html" target="_blank" rel="noopener noreferrer">quarto_render の使い方（英語）↗</a>
        </details>
        <p><T>同じフォルダに図のファイル `rt-gaps.png` ができ、`report.html` が上書きされます。ダブルクリックで開き、正解10試行で平均差が **80.08ミリ秒** になったか確認します。</T></p>
        <details>
          <summary>原稿から本文・表・図ができる仕組み</summary>
          <p><T>冒頭の `engine: julia` で実行する言語を指定します。R Markdownで `&#123;r&#125;` の区画にコードを書いたことがあれば、ここでは `&#123;julia&#125;` の区画を探してください。ターミナルで作った変数は使わず、原稿内でパッケージとCSVを読み込み直します。</T></p>
          <p><T>Juliaでは `groupby` で参加者と条件ごとに行を分け、`combine` で平均を求めます。`unstack` で一致と不一致を横に並べ、各人の差を求めます。`people.gap` がその3人分の差です。Rの `dplyr` なら、グループ別の集計は `group_by` と `summarise` に当たります。</T></p>
          <p><T>`@printf` で小数第2位までそろえて表の各行を書き出し、`#| output: asis` でQuartoに表として読ませます。図ではCairoMakieの `scatter!` が3人の点、`hlines!` が平均の破線を描きます。</T></p>
          <a href="#lesson/groupby-join/2">参加者や条件で行をまとめる練習へ →</a>
        </details>
        <p><T>次は `report.qmd` をテキストエディタで開き、`correct_only = true` の1行を次のように書き換えて保存します。</T></p>
        <CodeBlock lang="report.qmd" code="correct_only = false" />
        <p>次のコマンドでもう一度レンダリングし、手元のHTMLを再読み込みします。3人のうち、差が変わらなかったのは誰でしょうか。</p>
        <CodeBlock lang="ターミナル" code={render} />
        <details>
          <summary>全試行の結果と答えを確かめる</summary>
          <p><strong>P02</strong> は4回とも正解で、差は80.65ミリ秒のままです。誤答を1件ずつ含めると、P01の差は55.05から75.50に増え、P03の差は104.55から91.80に減ります。</p>
          <p className="mt-2"><T>人数は3人のまま、試行数は12、平均差は **82.65ミリ秒** です。本文と表の最下行、図の破線が同じ平均を表します。変わらないときは、開いているのが手元の `report.html` か確認しましょう。`true` に戻して再びレンダリングすれば、最初の結果に戻せます。</T></p>
        </details>
      </Step>

      <Step title="5　読む人と、再分析する人に渡す">
        <p><T>**結果を読んでもらう**なら `report.html` だけを渡せます。`embed-resources: true` で図や表示に必要なファイルを埋め込んでいます。コードは折りたたんでも読めます。共有前に、個人名や非公開の記録が含まれていないか確認しましょう。</T></p>
        <p><T>**再分析してもらう**なら、原稿、共有できるCSV、2つの設定ファイル、実行手順を一緒に渡します。どの行を集計したかと、JuliaとQuartoの版も伝えます。</T></p>
        <div className="flex flex-col items-start">
          <a href="#lesson/git-research-history">Gitで記録するものと公開できるものを分ける →</a>
          <a href="#lesson/r-to-julia">同じCSVでRからJuliaを呼び、平均差を確かめる →</a>
          <a href="#study/rt">反応時間の研究実習へ →</a>
        </div>
      </Step>
    </article>
  );
}
