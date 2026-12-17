# 反応時間のCSVからHTMLレポートを作る

文字の意味とインクの色が違うと、色を答えるまでの時間はどう変わるでしょうか。参加者3人がそれぞれ4回答えた練習用の記録を使います。

**読むだけなら、ZIPを展開して `report.html` をブラウザで開きます。** Juliaのインストールは不要です。表の上の「参加者別の表を作る」を押すと、表を出力したコードが読めます。

## 1　作り直す準備

[Julia](https://julialang.org/downloads/)と[Quarto](https://quarto.org/docs/get-started/)を使います。動作を確認した組み合わせはJulia 1.12.6とQuarto 1.7.33です。初回はインターネットに接続します。

展開した `rt-report` フォルダでターミナルを開きます。VS Codeでは「ファイル」からこのフォルダを開き、「ターミナル」から「新しいターミナル」を選べます。

| ファイル | 何に使う？ |
|---|---|
| `report.qmd` | 文章とJuliaのコードを書いた原稿。編集するのはこのファイルです。 |
| `rt_data.csv` | 1行が1試行。参加者、条件、反応時間（ミリ秒）、正誤の順です。 |
| `Project.toml` | この研究で直接使うパッケージの一覧です。 |
| `Manifest.toml` | 各パッケージが必要とするものも含めて、使う版を記録しています。 |
| `report.html` | ブラウザで読む完成版。作り直すたびに上書きされます。 |

ターミナルで次の行を実行します。`--project=.` で、今いるフォルダの環境を選びます。

```sh
julia --project=.
```

`julia>` と表示されたら、次の1行を実行します。`true` なら原稿が見つかりました。`false` なら `exit()` で戻り、原稿があるフォルダで開き直してください。

```julia
isfile("report.qmd")
```

## 2　パッケージをそろえてCSVを読む

引き続き `julia>` で、次の行を順に実行します。`Precompiling` と表示されたら、準備が終わって `julia>` が戻ってくるまで待ちます。図を描くパッケージの準備などで、初回は10分以上かかる場合があります。

```julia
using Pkg
Pkg.instantiate()
using CSV, DataFrames
df = CSV.read("rt_data.csv", DataFrame);
size(df)
```

最後の答えは `(12, 4)` です。12行、4列の表を読み込めました。`Pkg.instantiate()` は設定ファイルの記録から環境をそろえます。`using` は今起動しているJuliaでパッケージを読み込みます。自分の研究に新しいパッケージを追加する `Pkg.add` は、この実習では不要です。

## 3　原稿からHTMLを作る

`julia>` で `exit()` を実行し、ターミナルに戻って次を実行します。

```sh
quarto render report.qmd --to html
```

初回はQuartoがJuliaを動かすための準備もします。`Output created: report.html` と表示されたら、同じフォルダの `report.html` を開きます。作図に使った `rt-gaps.png` も同じフォルダに保存されます。Quartoは原稿の中のコードを上から実行するので、手順2で作った変数には依存しません。

## 4　誤答を含めて作り直す

`report.qmd` をテキストエディタで開き、`correct_only = true` を `correct_only = false` に変えて保存します。手順3の `quarto render` コマンドをもう一度実行し、ブラウザで手元のHTMLを再読み込みします。本文の試行数、表の「差」の列、図の点と破線を比べてください。

| 使う試行 | 試行数 | P01 | P02 | P03 | 3人の平均 |
|---|---:|---:|---:|---:|---:|
| 正解のみ | 10 | 55.05 | 80.65 | 104.55 | 80.08 |
| 全試行 | 12 | 75.50 | 80.65 | 91.80 | 82.65 |

値は参加者ごとに「不一致の平均 − 一致の平均」を求めた差（ミリ秒）です。P02は全問正解なので、点の位置が変わりません。最初の結果に戻すには `true` に戻して再びレンダリングします。

## 5　共有する

このHTMLには図と書式が埋め込まれています。読む人にはHTMLを1つ渡せます。折りたたんだコードも読めるので、個人名や非公開の記録が含まれていないことを確認しましょう。再分析する人には、原稿・共有できるCSV・2つの設定ファイルとこの手順も渡します。

## 参考資料

- [Juliaのプロジェクト環境](https://pkgdocs.julialang.org/v1/environments/)
- [QuartoでJuliaを使う](https://quarto.org/docs/computations/julia.html)
- [HTMLに表示用ファイルを埋め込む](https://quarto.org/docs/output-formats/html-basics.html#self-contained)
