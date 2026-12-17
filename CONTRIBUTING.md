# 教材の追加と動作確認

公開サイトの学習ロードマップは読者向けです。教材の公開条件や研究段階の検証範囲は、[保守と研究計画](validation/maintenance-roadmap.html)と[検証環境](validation/README.md)を参照してください。

## レッスンの追加方法

`npm run lesson` で章IDとタイトルを一覧できます。`npm run lesson -- r-to-julia` のように章ID、タイトルの一部、または本文ファイルのパスを渡すと、対象が1章ならコース内の位置、検索語、画面順、画像、配布物、変更時に選ぶ検査と対象ページ番号を表示します。説明ページ番号は `pages` の先頭を1とします。URLの末尾の番号には途中問題も含みます。

レッスン本文は1本につき1ファイルです。`src/data/lessons/<セクション>/` に本文を追加し、`src/data/lessons/catalog.js` に同じ `path`・`id`・`title`・`tag`・`exCount` と、本文に実在する検索語 `kw`（5語以上）を登録します。本文だけでは一覧に表示されず、同期検査・検索語検査も失敗します。

```
src/data/
├── sections.js          ← セクション定義(順序・配色)。新セクション時のみ編集
└── lessons/
    ├── catalog.js       ← 一覧用の登録情報。教材の追加・変更時に同期
    ├── index.js         ← カタログから本文を遅延読込。通常は編集不要
    └── 0-basics/
        ├── l01-intro.js ← 1レッスン = 1ファイル
        └── ...
```

- ファイル名は `l01-`, `l02-` とゼロ埋め(名前順がレッスン順になります)
- レッスン番号は自動採番のため、ファイルには書きません
- 公開範囲が変わる場合は `public/roadmap.html`、関連Notebook・検査も同じ変更で更新します
- データの形式を間違えると `npm test` が失敗し、デプロイされません

通常は説明の後に全問題を並べます。問題を途中に置く場合は、各問題に `afterPage: "説明ページのtと同じ文字列"` を指定します。その説明の直後に問題を表示し、問題の下から同じ説明を開けます。参照先は章内で一意である必要があり、見出しを変更するときは `afterPage` も更新してください。問題番号と進捗は引き続き `ex` の配列順なので、読順に合わせて並べます。回帰診断とVIFの章で使用しています。

各章の `reflection.question` と `reflection.answer` に、修了時の振り返りの問いと解説を用意します。練習問題とは別の例で、答えの理由や結果の読み方を説明できる問いにします。任意の振り返りは採点数に含めません。

`rNote` は対応するページに書きます。`src/data/toolkit.js` で `compareR: true` を指定したコースでは、各レッスンに少なくとも1つ必要で、説明を最初から開いて表示します。`nextPath` を指定すると、修了後の一覧から次のコースに進めます。

## 開発

Node.jsは `.node-version` のメジャー版を使います。`npm run check -- doctor` はNode.js、Julia、Python、Quarto、R、JuliaConnectoRの版とWeb用パッケージの有無を表示します。本編と多カテゴリモデルの両方で、Juliaが直接依存するパッケージを見つけられるかも確認します。実際の読み込みや数値計算は各検査で確かめます。

普段の編集ではリポジトリのルートで次を実行します。1行目は検査の予定を確認するときに使います。2行目だけで検査の選択と実行ができます。

```bash
npm run check -- changed --isolated --plan
npm run check -- changed --isolated
```

`changed` は `HEAD` と現在の作業ツリーを比較します。ステージ済みの編集、未ステージの編集、削除、移動前後のパス、Gitが無視していない新規ファイルが対象です。差分がなければ検査を行いません。`--since HEAD~1` を加えると、直前のコミットを含めて現在のファイルを検査します。

`--isolated` はGitで管理中のファイルと、検査対象のフォルダに新しく追加した未追跡のファイルを一時ディレクトリへコピーします。保存した未コミットの編集も対象です。Gitが無視する未追跡ファイル、`.env`、演習の個人用解答、テンプレートの非公開入力はコピーしません。終了時には一時コピーとその中の出力を削除します。

Web用の依存は一時コピーで `npm ci` を実行して用意します。必要なNode.jsの版が異なる場合は `npm exec` で指定版を使います。初回やキャッシュにないパッケージの取得にはネット接続が必要です。npmのキャッシュ、Juliaのパッケージ、ブラウザ本体は通常の環境を使います。

開発サーバーを使う場合や、失敗したブラウザ検査の画像・トレースを手元に残したい場合は、通常の作業コピーで実行します。

```bash
npm ci
npm run dev
```

### 検査を選ぶ

`changed` は差分があれば `quick` を選び、ファイルの場所に応じて検査を追加します。たとえば `src/study/ReportGuide.jsx` の編集には実習のブラウザ検査、`examples/rt-report/report.qmd` の編集にはさらにZIPの照合とQuartoでの再実行が加わります。`public/data/rt_data.csv` はR連携とHTMLレポートの両方で使うため、両実習の再実行、掲載例とノートの検査も選びます。

判定はファイル単位です。新しい配布物や連携先を追加するときは `scripts/check-changes.mjs` の判定と `scripts/check-workspace.mjs` のコピー対象を確認してください。必要な検査を `changed study` のように追加することもできます。`npm run check` の既定は `quick` です。

```bash
npm run check -- changed --since HEAD~1 --isolated --plan
npm run check -- bundles
npm run check -- release --isolated
```

| 対象 | 検査内容 |
| --- | --- |
| `quick` | Vitestと本番ビルド |
| `flow` | 本文の表示、検索、ロードマップ、キーボード操作や画面遷移 |
| `study` | 反応時間の研究実習、HTMLレポート、RからJuliaを呼ぶ実習の画面とダウンロード |
| `answers` | 全問の登録解と進捗、R入門とR統計の両コースを幅320pxで修了まで操作 |
| `browser` | `flow`、`study`、`answers` を含む本編の操作と静的P2プレビュー |
| `bundles` | Pythonの標準ライブラリで両実習のZIPを原本と照合し、完成版HTMLの本文・表・図を検査 |
| `chapters` | 掲載コードの対象ページと、反応時間の研究実習のスクリプトを実行 |
| `examples` | `chapters` と配布レシピ14本 |
| `r-bridge` | RからJuliaに接続し、配布ZIPで2通りの集計を照合 |
| `report` | 配布用HTMLとZIPを照合し、Quartoで正解のみ・全試行を再実行 |
| `notebooks` | 演習ノートの解答判定とフィードバック |
| `numeric` | 本編の数値検査の選択と実行 |
| `public` | GitHubの公開条件に対応する `quick browser numeric notebooks examples` |
| `release` | 公開前の一式。`public` に `bundles r-bridge report` を追加 |

検査コマンドは配布物の更新も公開も行いません。原本を編集したら、下記の各実習の `--build` で配布物を更新します。`bundles` を含めると、Web用パッケージの導入やJuliaの起動の前にZIPの不一致を検出できます。

ブラウザ検査にはChromiumを使います。必要ならNode.jsの指定版で `npm ci` を実行した作業コピーで `npx playwright install chromium` を実行してください。`npm run test:e2e -- --grep 'R入門'` のように個別のテストを選ぶこともできます。登録解の受理は、設問の正しさや初学者の理解を保証しません。

Juliaの検査にはJulia 1.12を使います。`--isolated` では、掲載例やノートの検査に入る前に `validation`、数値検査にはさらに `validation/categorical` のパッケージを準備します。R連携とQuarto実習は、それぞれ配布用の設定ファイルから独立した環境を復元します。初回はダウンロードと事前コンパイルに時間がかかります。通常の作業コピーでは [検証環境](validation/README.md) を事前に準備してください。検査は最初の失敗で停止します。R・Stanの完全検査、Plutoでのノート全体の実行、研究用P2検査はそれぞれ別の手順です。

`main` 宛てのPRでは公開条件を検証します。GitHub Pages への公開は `main` の更新時または `main` での手動実行時に、すべての必須検査が通った後に行います。

公開条件はWeb検査、本編の数値検証22本、演習ノートの解答判定、掲載例・配布レシピの実行、本編と静的P2プレビューのブラウザ検査です。P2研究の数値検証12本とローカルAPIの実行検査は、別の `.github/workflows/p2-research.yml` で変更時・毎週実行し、Pages公開の依存先にはしません。数値検証の対象・準備手順は [validation/README.md](validation/README.md) を参照してください。

### 掲載コード・解答判定の検査

[検証環境](validation/README.md)の準備後、Node.js 24 と Julia 1.12 が使える状態で実行します。PDFレシピは日本語フォントが必要です。Linux では `fonts-noto-cjk` を入れるか、`JULIA_JP_FONT` にフォントファイルのパスを指定してください。

```bash
julia --startup-file=no --project=validation scripts/notebook-input-test.jl
julia --startup-file=no --project=validation --threads=2 scripts/teaching-examples-test.jl
```

二項GLMMの対話図は `public/data/glmm-probabilities.jl` の合成データから作ります。`julia --startup-file=no --project=validation scripts/build-glmm-figure.jl` で `src/data/glmmPredictions.json` を更新します。`chapters` は80人×16項目×3通りの符号化について、図とJuliaの予測、係数、観測条件を照合します。`Rscript` があれば、Rで符号化の向き、個人平均、標準化、逆リンクも確認します。区間の静止画は `glmm-predictions` の説明2〜4を配布ファイルと同じディレクトリで順に実行し、生成した `glmm-intervals.svg` を `public/figures/` に置きます。

補講24の図とJulia実習は同じ `public/data/gamm-grid.csv` を読みます。表の更新時は章の冒頭から保存した `gamm-curves.R` を空のフォルダで `Rscript --vanilla gamm-curves.R` として実行し、生成されたCSVを配置します。`Rscript` と `mgcv` がある場合、`chapters` は再推定して全列を照合し、設計行列で直接引いた差と分散も確かめます。[predict.gam](https://stat.ethz.ch/R-manual/R-devel/library/mgcv/html/predict.gam.html) の `lpmatrix` と [vcov.gam](https://stat.ethz.ch/R-manual/R-devel/library/mgcv/html/vcov.gam.html) の `unconditional` を参照してください。

補講25〜29のJulia・R実習は `src/data/eyePractice.js` で各ページのコードから組み立てます。補講25・28は同じ `public/data/gaze-pupil.csv` を使います。補講27・29の予測表を更新するときは、空のフォルダに章の冒頭からRの実習を保存し、`Rscript --vanilla visual-world.R` と `Rscript --vanilla pupil-gamm.R` を実行します。`visual-world-refit.csv` と `pupil-gamm-refit.csv` の値を確認し、ファイル名から `-refit` を除いて `public/data/` に配置します。補講29では生成時の既知の係数0.6を使います。[bam](https://stat.ethz.ch/R-manual/R-devel/library/mgcv/html/bam.html) の `AR.start` と `std.rsd`、[predict.gam](https://stat.ethz.ch/R-manual/R-devel/library/mgcv/html/predict.gam.html) の `lpmatrix` を参照してください。図は作業コピーで `julia --startup-file=no --project=validation scripts/generate-lesson-figures.jl` を実行し、該当のSVGと掲載値を確認します。

日常の表操作は `src/data/rPackages.js`、ファイル形式や研究用パッケージの対訳は `src/data/researchPackages.js` に追加します。`recipeId` で完成図のあるレシピを指定できます。作図例は `src/data/plotRecipes.js` と `src/data/toolkit.js` のレシピ5を参照してください。配布するコードで作ったPNGを `public/figures/recipes/` に置きます。`examples` は5枚のPDF・PNGの形式、4つの作図用CSVと代表値を検査します。

`rPackages` はパッケージ名の絞り込みに使います。`chapters` で補講21・22と逆引きの主な表操作を検算します。`Rscript` とreadr・dplyr・tidyrがそろう場合は補講21の横持ち表をJuliaの出力と照合します。修正問題は `fill` の `initial` に修正前の文字列、`before` と `after` にそれぞれの標準出力を指定します。問題のコードは単独で実行できる形にし、`rt_data.csv` を読む場合は `trials: true` を付けます。`npm run lesson -- 章ID` で確認した問題のページ番号を `catalog.js` の `repairSteps` に配列で記載します。`chapters` で修正前と `accept` の全候補を別々のモジュールで実行します。入力は表示と文字列照合に使い、実行しません。

抽出する章とページ番号は `scripts/teaching-chapters.mjs` にあります。`scripts/teaching-examples-test.jl` はCSVの読み込み・集計・結合、参加者ごとの条件差、記述統計・確率分布・検定・回帰・混合モデル、符号化・中心化・予測プロット、中級1・3・5、上級5・6、交互作用・GAMM、視線計測と瞳孔径、表操作とコードレビューなどの計112欄を画面と同じコピー処理で取り出し、REPLのスコープ規則で実行して掲載出力と照合します。JIT入門の2欄では実行時間の大小を固定せず、平均と配列の型を検査します。配列の共有とコピーの6欄では、出力、元の列と換算後の全行、列の共有を確認します。`Rscript` があれば、数値ベクトルとCSVのRの比較例も実行します。型安定性とJITの5欄は入力型を変えたときの値と型を確認し、`@code_warntype` の2欄は `Body::` の行を大文字・小文字を区別せず照合します。`Rscript` があればRの `0` と `0L` の違いも検査します。多重ディスパッチ入門はJuliaの4欄と、`Rscript` があればRの2欄を実行し、配列どうしのメソッドを追加する前後の結果を確認します。ループとドット記法はJuliaとRの各5欄を順に試し、換算結果、試行順と境界値による連続回数の違いを確かめます。発展例の `BenchmarkTools` は手元で実行し、5万件の結果の一致を確認します。時間の大小は採点しません。反応時間の研究実習では、配布CSVを使ってブラウザの集計と `src/study/rt-study.jl` の出力を比較します。`Rscript` があれば `rt-study.R` も同じ条件で実行します。配布レシピ14本も一時ディレクトリで実行し、欠測、非有限値、先頭ゼロ付きIDなどを検査します。

### RからJuliaを呼ぶ実習

`examples/r-to-julia/` のソースと `public/data/rt_data.csv` を使います。Python 3、Rscript、Julia、RパッケージのJuliaConnectoRが必要です。R 4.6.1、Julia 1.12.6、JuliaConnectoR 1.1.7で確認しています。初回のパッケージ取得にはネット接続が必要です。

- `python3 scripts/build-r-to-julia.py --build` は一時フォルダでRからJuliaを呼び、検査に通ったZIPを `public/templates/r-to-julia.zip` に書き出します。
- `npm run check -- r-bridge --isolated` は配布ZIPとソースを照合し、数値・欠損の往復、2つの集計条件、CSVの行順を変えた場合と片方の条件が欠けた場合を確かめます。Juliaの設定ファイルとRの `JULIA_PROJECT` が変わっていないことも調べます。
- `r-connect.png`、`r-gaps.png`、`r-run.png` はZIPを展開した作業フォルダでRを起動し、連携レッスンにある順に実行して撮影します。本文のコードがRなら `lang: "R"` と `screen` を組み合わせます。

### HTMLレポート実習

原稿・Juliaの設定・読者向け手順は `examples/rt-report/`、CSVは研究実習と共通の `public/data/rt_data.csv` です。配布物には、この5ファイルと正解のみの完成版HTMLを入れます。Python 3の標準ライブラリを使います。再実行と更新にはJuliaとQuartoも必要です。Julia 1.12.6とQuarto 1.7.33で動作を確認しています。

- `python3 scripts/build-rt-report.py` はZIPの内容を原本と照合し、HTMLの本文・表・図・外部参照を検査します。
- `npm run check -- report --isolated` は上記に加えて、一時フォルダで環境を復元し、原稿の `correct_only` を切り替えて両条件の数値と図の変化を確認します。初回はパッケージの準備に時間がかかります。
- `python3 scripts/build-rt-report.py --build` は両条件の検算後に `public/templates/rt-report.html` と `rt-report.zip` を作り直します。ブラウザで完成例とZIP内のHTMLを開いてから、原本と配布物を一緒にコミットします。

### JuliaとRの実行画面

`public/screens/` のPNGはJupyterLabのターミナルでJulia 1.12.6、R 4.6.1、Quarto 1.7.33を実行して撮影したものです。JIT入門では新しいJuliaで `mean_rt` を定義してから小数の例、型を変える例の順に実行し、Rは別のコンソールで撮影します。時間やコンパイルの割合は毎回変わるので、撮り直したら本文と代替テキストも合わせます。型安定性とJITでは `late` と `delay` を本文の順に定義し、`@code_warntype` の出力は入力から次の `julia>` までを撮影します。多重ディスパッチ入門では新しいJuliaで数どうしの `gap` だけを定義してから、片方が配列の2つの定義と計算結果を撮影します。配列の共有とコピーは例ごとに `rt` を初期化し、表の例は配布用の `rt_data.csv` を読み込みます。HTMLレポート実習の2枚は、展開したZIPのフォルダで手順を実行して撮影します。反応時間の研究実習や入門レッスンの実行画面を差し替えるときは配布CSVと `src/study/rt-study.jl`、`src/study/rt-study.R` だけを同じ作業フォルダに置きます。レッスンのコードは1行ずつ対話画面で実行し、入力待ちの印と結果が見える状態でターミナルだけを撮影します。ユーザー名、ファイルの絶対パス、履歴、通知が写っていないことを確認してください。

`src/data/consoleScreens.js` に原寸と代替テキストを登録し、レッスンの `screen` で指定します。Rの比較欄には `rNote` と、入力用の `rCode` を用意します。研究実習の発展例は `src/study/paired.js` の2通りです。`npm run check -- chapters` で研究実習のJuliaと、RscriptがあればRの出力も照合します。PNGの内容は画像を開き、表示された値と対応するコードを目視で照合してください。

### キーボード操作・拡大表示の確認

`npm run test:e2e`には、本文へ移動するリンク、画面切替後の見出しへのフォーカス、3形式の解答と正解・ヒント後の操作、クリア済み問題への再訪を含みます。コードと実行結果の欄はTabで選択でき、横に長いコードは左右キーでスクロールできます。読み上げ用の本文領域・見出し・問題文との関連付け・通知欄も確認します。

代表画面について幅320 CSS px、幅640／320 CSS pxでルート文字サイズ200%の表示を検査します。320 CSS pxは[W3Cのリフローの説明](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html)を参考にしていますが、文字サイズ変更はブラウザーのズーム操作そのものではありません。全教材・全達成基準の検査やWCAG適合認定を意味しません。Safari・実機、実際の200%／400%ズーム、VoiceOver／NVDAによる読み上げ順序・通知の重複・コードの読みやすさは別途確認が必要です。

## R・Stan配布templateの検査

通常分析と、利用できる場合のR連携は次で確認します。

```bash
julia --project=examples/reproducible-study -e 'using Pkg; Pkg.instantiate()'
julia --project=examples/reproducible-study scripts/reproducible-template-check.jl
```

CmdStanを含む完全検査はC++ toolchainと約51 MBのdownloadを要します。macOS／Linuxでは次を実行します。

```bash
julia --project=examples/reproducible-study examples/reproducible-study/code/setup_cmdstan.jl
RUN_STAN_TEMPLATE_CHECK=1 julia --project=examples/reproducible-study scripts/reproducible-template-check.jl
```

同じ完全検査を`.github/workflows/bridge-smoke.yml`がLinux／Windowsで変更時・毎週実行します。2026-09-05に両環境でCmdStanの新規buildからR／Stan成果物の生成・再利用まで確認済みです。第三者による引き継ぎ確認は未実施です。

ここで検査しているR連携は `Rscript --vanilla` によるファイル受け渡しです。RCall・JuliaCallの埋め込み実行は定期CIの対象ではなく、これらの教材例の動作を代わりに保証するものではありません。利用する場合は、対象環境で版と型変換を別に確認してください。

## P2研究の検査

P2の打切り・切断尤度は、公開教材へ入れる前のresearch検証です。既存環境へ依存を増やさず、`validation/p2-likelihood/`の隔離環境でだけ実行します。実参加者へ共有する静的な[研究UI preview](https://ryuya-dot-com.github.io/Learning_Julia/validation/p2-likelihood/ui-preview.html)だけは、検索非掲載・教材catalog非掲載で公開します。固定合成fixtureだけを使い、入力の送信・保存、telemetry、公開計算APIはありません。

selection-count likelihoodは、[研究用教材ドラフト](validation/p2-likelihood/SELECTION_COUNT_TEACHING_DRAFT.md)で直感、手計算、Julia例、反例、理解確認まで読めます。[実行可能な研究用Pluto Notebook](validation/p2-likelihood/selection-count-teaching-notebook.jl)では、観測契約、人数なし／ありfit、区間status、family誤指定を同じ固定seed例で確認できます。[研究用Web UI設計](validation/p2-likelihood/WEB_UI_PREVIEW_DESIGN.md)と参加者向けpreviewでは、その内容を入力表・結果表・誤答別feedbackへ移しています。[versioned結果I/O契約](validation/p2-likelihood/RESULT_IO_SCHEMA.md)は、Julia生成reportを未解決行つきJSON／CSVへ書き、Web側でschema v1を検査します。[研究用API境界](validation/p2-likelihood/API_BOUNDARY_DESIGN.md)は、loopback限定のsession／CSRF・rate limit・bounded body・killable Julia workerを固定しています。[初学者利用者テストprotocol](validation/p2-likelihood/LEARNER_USABILITY_PROTOCOL.md)は、非誘導task、teach-back rubric、2 round、privacy境界を事前固定しましたが、実参加者記録はまだ0件です。静的previewの公開は、公開レッスンcatalogへの昇格、公開Notebook化、推定serviceの公開を意味しません。

```bash
julia --startup-file=no --project=validation/p2-likelihood scripts/setup-validation-env.jl
python -m pip install -r validation/p2-scipy/requirements.txt
julia --startup-file=no --project=validation/p2-likelihood scripts/run-numeric-checks.jl --p2
julia --startup-file=no --project=validation/p2-likelihood validation/p2-likelihood/selection-count-teaching-notebook.jl
julia --startup-file=no --project=validation scripts/p2-selection-count-notebook-exec.jl
npm run test:p2-ui
npm run test:p2-api
```

## コード例の方針

教材の数値例は `scripts/` の独立した検証コードで再実行します。ただし、CIは教材中のすべてのコード断片を抽出して実行する仕組みではありません。環境設定例や外部連携例を含め、掲載されていることと継続検証の対象であることを区別します。
ノートはPlutoでの初期表示と解答判定を別々に検査します。全解答を入力してノートを最後まで実行する検査は、手元の解答ファイルを使う別手順です。ブラウザ自動検査はChromiumが対象で、Safari・実機・読み上げでの利用を保証するものではありません。
乱数を使う例は、同じシードでもJuliaのバージョンによって結果がわずかに変わることがあります。

## 配布テンプレートの引き継ぎ確認

まず自分以外の1人に、配布用のアーカイブと同梱のREADMEだけを渡して次を順に行ってもらいます。操作方法は教えず、止まった場所、表示されたerrorから次の行動を判断できたか、成果物を自分の言葉で説明できたかを記録します。

1. archiveを展開し、通常分析を実行して、入力、加工済みdata、集計表、実行記録の場所を示す。
2. Rがある環境でR連携を2回実行し、`created`と`reused`の違い、Rが作った成果物とJuliaが検査した内容を説明する。Rがない場合は、どの確認で停止したかを説明する。
3. C++ toolchainを使える環境でCmdStanを準備し、Stan連携を2回実行する。model、入力JSON、chain別draws、summary、diagnose、解析解との照合を区別して説明する。

記録するのは、最初に止まった手順、自己回復できたか、説明できなかった区別、所要時間だけです。氏名、連絡先、端末名、local path、生のlogはこのrepositoryへ保存しません。現在確認済みなのは自動検証と開発環境でのclean runであり、第三者による引き継ぎ確認は未実施です。1人の結果は説明や導線の修正にだけ使い、理解率や教育効果の根拠にはしません。
