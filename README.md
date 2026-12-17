# はじめてのJulia — 研究室のためのプログラミング入門

実験の反応時間を例に、Juliaの書き方とデータの読み方を学ぶ日本語の自習教材です。[教材を開く](https://ryuya-dot-com.github.io/Learning_Julia/)

ブラウザでは、コードの結果を予想してから表示例と比べ、練習問題に答えます。各レッスンの修了画面では、短い問いに自分の言葉で答えてから「考え方を見る」で確認できます。読むだけならインストールは不要です。自分でコードを実行するときはPCにJuliaを入れます。進みぐあいは画面の再読み込みでリセットされます。

## どこから始める？

- **プログラミングが初めての方**は、[画面に文字を表示する](https://ryuya-dot-com.github.io/Learning_Julia/#lesson/julia-introduction)ところから始めます。配列や関数に慣れたら、5回分の反応時間の平均を求めてみましょう。
- **Rを使ったことがある方**は、[Rから始めるJulia](https://ryuya-dot-com.github.io/Learning_Julia/#course/r-first)で、代入、ベクトル、欠損値、CSVの読み込み、条件別の集計を学べます。続きの[Rから進むJuliaの統計解析](https://ryuya-dot-com.github.io/Learning_Julia/#course/r-stats)では、表の整形から検定、相関、回帰まで、同じ操作を両言語で見比べます。RとJuliaを接続する準備は不要です。
- **最初の計算だけ遅く感じた方**は、[初回と2回目の違い](https://ryuya-dot-com.github.io/Learning_Julia/#lesson/jit-first-run)で、Juliaの `@time` とRの `system.time()` の画面を見ながら、平均の値と計算にかかった時間を読み分けられます。
- **作業用の値を変えたら元の値まで変わった方**は、[配列の共有とコピー](https://ryuya-dot-com.github.io/Learning_Julia/#lesson/array-copy)で、先頭の値を変えたときにどの平均が変わるか、図を操作して確かめられます。
- **ループとドット記法で迷った方**は、[反応時間の換算と連続回数](https://ryuya-dot-com.github.io/Learning_Julia/#lesson/loops-broadcast)で、試行順が関係する計算を1回ずつ追えます。5万件の換算にかかる時間を測る例もあります。
- **引数を変えたら `MethodError` が出た方**は、[多重ディスパッチ入門](https://ryuya-dot-com.github.io/Learning_Julia/#lesson/multiple-dispatch)で、数と配列を切り替えて、どの定義が使われるかを確認できます。
- **Rの関数名から探す方**は、[逆引き対訳](https://ryuya-dot-com.github.io/Learning_Julia/#toolkit)でパッケージ名を選び、`count` や `pivot_wider` などを入力できます。[dplyr・tidyrからJuliaの表操作へ](https://ryuya-dot-com.github.io/Learning_Julia/#lesson/tidyverse-julia)では、同じ12試行をRとJuliaで集計します。
- **AIが書いたコードを点検したい方**は、[集計コードを読んで直す](https://ryuya-dot-com.github.io/Learning_Julia/#lesson/readable-julia)で、列名や変数名を読み解き、集計の単位と時間の換算を直せます。2つの補講はそれぞれ単独で試せます。
- **RのsjPlotで予測図を作っていた方**は、[条件の符号化](https://ryuya-dot-com.github.io/Learning_Julia/#lesson/contrast-coding)と[中心化・標準化](https://ryuya-dot-com.github.io/Learning_Julia/#lesson/centering-scaling)を確認してから、[GLMMの予測図](https://ryuya-dot-com.github.io/Learning_Julia/#lesson/glmm-predictions)で参加者と項目を変えて確率差を比べられます。
- **RとJuliaで `0` の型を比べたい方**は、[型安定性とJIT](https://ryuya-dot-com.github.io/Learning_Julia/#lesson/type-stability)で、遅れがないときに返すゼロの書き方を変え、返り値の型を比べられます。
- **手元で試す方**は、[Juliaをインストール](https://ryuya-dot-com.github.io/Learning_Julia/#lesson/local-environment)し、[反応時間](public/data/rt_data.csv)と[参加者情報](public/data/participants.csv)の練習用CSVを使ってください。演習ノートはJuliaでPlutoを起動して開きます。

## 確率差を解釈して報告する

[交互作用を確率差で読み、結果表にまとめる](https://ryuya-dot-com.github.io/Learning_Julia/#lesson/interaction-report)では、正答のオッズ比が2群とも3なのに、確率差が15ポイントと25ポイントになる例を扱います。JuliaとRの実習ファイルは冒頭で保存できます。各ページの教科書・論文の案内から、同じ考え方を別の例でも確認できます。[統計と視線計測の補講で紹介する文献18件（BibTeX）](public/data/model-reading.bib)も保存できます。

[GAM・GAMMで反応時間の曲線を比べる](https://ryuya-dot-com.github.io/Learning_Julia/#lesson/gamm-curves)では、40人が60回ずつ応答する例で、序盤と後半の条件差を比べます。[観測平均と予測の表](public/data/gamm-grid.csv)を使えばJuliaだけで平滑化と区間の計算を試せます。元の試行を生成してモデルを推定するRの実習には `mgcv` を使います。

[結果表と報告文](https://ryuya-dot-com.github.io/Learning_Julia/#lesson/interaction-report/10)では、条件を引く向きと対象集団の構成比を変え、どの推定値と区間が動くかを試せます。1人が何度も答える例は[GLMMの予測](https://ryuya-dot-com.github.io/Learning_Julia/#lesson/glmm-predictions)で扱います。

## 視線と瞳孔径を分析する

[視線計測と瞳孔径](https://ryuya-dot-com.github.io/Learning_Julia/#course/eye-tracking)の補講25〜29は、関心のある章から試せます。[架空の2試行](public/data/gaze-pupil.csv)で、瞬きや瞳孔径の欠測が視線の集計にどう影響するかを確かめます。英文読解の例では、最初に飛ばして後から戻った語をどう数えるかを考えます。

発展例では[視線の予測表](public/data/visual-world.csv)と[瞳孔径の予測表](public/data/pupil-gamm.csv)をJuliaで読み、指定した時刻の差を確率とミリメートルでそれぞれ求めます。図の下のつまみで時刻を動かすと、2条件の差を読み取れます。各章の冒頭からJuliaとRの実習ファイルを保存できます。Rの `mgcv` を使えば模擬データの生成からGAMMの推定まで試せます。

## 論文用の図を作る

[完成図からレシピを選ぶ](https://ryuya-dot-com.github.io/Learning_Julia/#toolkit/recipes)と、図の読み方と変更できる箇所、Juliaの実行手順が表示されます。[日本語フォントで複合図を組む例](https://ryuya-dot-com.github.io/Learning_Julia/#toolkit/recipes/makie-multipanel-pub)もあります。

| やりたいこと | 例で確かめられること |
|---|---|
| [同じ人の点を結ぶ](https://ryuya-dot-com.github.io/Learning_Julia/#toolkit/recipes/paired-lines) | 試行を参加者と条件の組で平均し、3人の変化を見比べる |
| [平均差の95%信頼区間を描く](https://ryuya-dot-com.github.io/Learning_Julia/#toolkit/recipes/difference-ci) | 個人ごとの差と、平均の推定に伴う不確かさを区別する |
| [2枚の図の軸をそろえる](https://ryuya-dot-com.github.io/Learning_Julia/#toolkit/recipes/shared-panels) | 正解のみに絞ったときに誰の値が変わるかを確かめる |
| [二項回帰の曲線と帯を描く](https://ryuya-dot-com.github.io/Learning_Julia/#toolkit/recipes/probability-band) | 観測割合、予測確率、各点の95%信頼区間を重ねる |

最初の3例では[練習用CSV](public/data/rt_data.csv)を使い、最後の例ではコード内でデータを作ります。各例でPDF、PNG、図に使った値のCSVを保存します。`ggplot2` の関数名が分かる方は[逆引き](https://ryuya-dot-com.github.io/Learning_Julia/#toolkit)で `geom_line` や `geom_errorbar` を検索しても作図例に移れます。

## 動くコードの誤りを見つける

[配列の修正問題](https://ryuya-dot-com.github.io/Learning_Julia/#lesson/arrays/8)では、試行を追加しても最後の値が表示されない理由を考えます。出力を予想してから入力欄の式を直すと、答え合わせの後に修正前後の出力例を比べられます。

ホームの「コード修正の問題を探す」から、18レッスンの19問を直接開けます。検索欄に「コード修正 欠損値」のように入力しても探せます。各問題の「手元のJuliaで直す（.jl）」を開くと、元のコードと必要なCSVを保存できます。ブラウザでは登録した答えと照合します。別の書き方を試すときは、手元でファイルを編集し、入力の値を変えて再実行してみましょう。

## JuliaとRの実行画面を見比べる

[最初の計算](https://ryuya-dot-com.github.io/Learning_Julia/#lesson/julia-introduction/3)では、入力を待つ印の右に `1 + 1` と打ち、Enterを押します。下の画像はJupyterLabのターミナルでJuliaとRを起動し、それぞれ実行した画面です。Juliaは普段のターミナルで、RはRStudioのコンソールでも試せます。

| Juliaの対話画面 | Rのコンソール |
|---|---|
| [![Juliaで1 + 1を計算し、次の行に2が表示された画面](public/screens/julia-calc.png)](public/screens/julia-calc.png) | [![Rで1 + 1を計算し、次の行に［1］2が表示された画面](public/screens/r-calc.png)](public/screens/r-calc.png) |
| `julia>` の後に入力します。 | `>` の後に入力します。`[1]` は結果の先頭の位置です。 |

[Juliaの起動とパッケージの追加](https://ryuya-dot-com.github.io/Learning_Julia/#lesson/local-environment/4)、[CSVの読み込み](https://ryuya-dot-com.github.io/Learning_Julia/#lesson/dataframes-introduction/2)、[条件別の集計](https://ryuya-dot-com.github.io/Learning_Julia/#lesson/groupby-join/2)でも、実行画面と自分の結果を比べられます。「画像を拡大」で文字を大きくできます。Rの例は「Rの書き方と比べる」を開いてください。

## 心理学の実験を体験する

[反応時間の研究実習](https://ryuya-dot-com.github.io/Learning_Julia/#study/rt)では、文字とインクの色が食い違うと反応時間が変わるかを調べます。予想を立て、正解試行だけを使うか全試行を使うかを選びます。練習用の12試行から参加者ごとの条件差を求め、別の集計方法とも比較して、最後に結果を一文でまとめます。

ブラウザだけで5段階を進められます。通常の練習問題とは別の実習です。再読み込みで入力が消えるので、報告は最後の画面で保存してください。手元でも試せるように、同じCSVを使うJuliaとRのコードも用意しています。[Juliaの実行結果](public/screens/julia-report.png)と[Rの実行結果](public/screens/r-report.png)で、参加者ごとの条件差の平均を表す `paired` の値を確かめられます。

報告画面の「発展実習」では、自分が選んだ試行を使って標準偏差、効果量、対応のあるt検定、95%信頼区間の読み方を学びます。3人分の練習例から一般化できる範囲を考えたら、[混合効果モデル](https://ryuya-dot-com.github.io/Learning_Julia/#lesson/mixed-models)で60人分の模擬データを扱います。

## RからJuliaの関数を呼ぶ

[RからJuliaを呼んで結果を受け取る](https://ryuya-dot-com.github.io/Learning_Julia/#lesson/r-to-julia)では、Rで反応時間を集計し、Juliaで参加者ごとの差を計算します。Rのコンソールに戻ってくるのは、`mean()` や `round()` が使える数値ベクトルです。

[実習ファイル一式（ZIP）](public/templates/r-to-julia.zip)を展開し、[準備と実行の手順](examples/r-to-julia/README.md)に沿ってRで `source("run.R")` を実行します。[接続の確認](public/screens/r-connect.png)、[関数の呼び出し](public/screens/r-gaps.png)、[2通りの集計結果](public/screens/r-run.png)は、実際のRコンソールで確認できます。使っているRパッケージは[JuliaConnectoR](https://cran.r-project.org/package=JuliaConnectoR)です。

## JuliaとQuartoでHTMLレポートを作る

[HTMLレポートの実習](https://ryuya-dot-com.github.io/Learning_Julia/#study/report)では、研究ごとにパッケージをそろえ、CSVから本文・表・図を作ります。ブラウザで[完成例](https://ryuya-dot-com.github.io/Learning_Julia/templates/rt-report.html)を開くと、表と図に使ったJuliaのコードも読めます。

手元で作り直すには[実習ファイル一式（ZIP）](public/templates/rt-report.zip)を展開し、[実行手順](examples/rt-report/README.md)に沿って進めます。原稿の `correct_only = true` を `false` に変えて、3人のうち誰の点が動くか予想してから、もう一度レンダリングしてみましょう。Rから始める方は、手順4の「Rのコンソールからレンダリングするには？」で `quarto::quarto_render()` を使えます。

## Rの書き方と比べる

例えば、Rで `mean(x, na.rm = TRUE)` と書いていた計算をJuliaで試してみましょう。

```julia
using Statistics
x = [500.0, missing, 540.0]
println(mean(skipmissing(x)))
```

記録のある2件の平均は `520.0` ミリ秒です。`missing` を0に置き換えると、3件の平均になり、答えが変わります。

## このリポジトリの収録内容

全87レッスン・360問・演習ノート8本を収録しています。公開サイトで利用できる範囲は[学習ロードマップ](https://ryuya-dot-com.github.io/Learning_Julia/roadmap.html)で確認できます。

| 学ぶ範囲 | 内容 |
|---|---|
| 番号付き全37レッスン | 文法、データ操作、可視化、統計的推論、回帰、測定、研究計画 |
| 中級編8本 | 高速化、並列計算、自作の尤度関数、機械学習 |
| 上級編8本 | 動的モデル、シミュレーション、階層モデル、計算結果の診断 |
| 連携5本 | R・Stan・Pythonとのデータの受け渡し |
| 補講29本 | 視線計測・英文読解・瞳孔径、GAM・GAMMと試行ごとの条件差、交互作用と結果表、dplyr・tidyrとJuliaの表操作、AIが書いた集計コードの修正、条件の符号化と計画比較、中心化と標準化、GLMMの予測プロット、型安定性とJIT、多重ディスパッチ入門、ループとドット記法の使い分け、配列の共有とコピー、JITコンパイルと実行時間、エラーの読み方、複数CSV入出力、分布選択・推定・予測診断、観測境界・依存・混合生成、再現可能な研究など |

教材を編集する方は[レッスンの追加と検証の手順](CONTRIBUTING.md)をご覧ください。

## ライセンス

| 対象 | ライセンス |
|---|---|
| コード(`src/` のUI・ロジック、ビルド設定) | [MIT](LICENSE) |
| レッスン本文・演習問題(`src/data/` のテキスト) | [CC BY 4.0](LICENSE-CONTENT) |

教材テキストを再利用する場合は、クレジットとして `Ryuya-dot-com` を表示してください。
