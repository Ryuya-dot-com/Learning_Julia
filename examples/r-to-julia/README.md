# RからJuliaを呼んで、3人の反応時間を比べる

文字の意味とインクの色が食い違うと、色を答えるまでに何ミリ秒余計にかかるでしょうか。Rで各参加者の平均時間を条件ごとに求め、Juliaで「不一致 − 一致」を計算します。結果はRの数値ベクトルに戻ります。

## 1　準備する

[R](https://cran.r-project.org/)と[Julia](https://julialang.org/downloads/)を使います。動作を確認した組み合わせはR 4.6.1、Julia 1.12.6、JuliaConnectoR 1.1.7です。RStudioでも、ターミナルから開いたRでも試せます。

ZIPを展開し、新しいRセッションを開きます。RStudioなら「Session → Set Working Directory → Choose Directory」で `run.R` があるフォルダを選びます。以下はすべてRのコンソールに入力します。

```r
file.exists("run.R")
Sys.which("julia")
```

1行目は `TRUE`、2行目はJuliaの実行ファイルの場所が目印です。空文字なら、Juliaのターミナルで `Sys.BINDIR` を実行します。表示されたフォルダをRの `Sys.setenv(JULIA_BINDIR = "ここにフォルダの場所")` に指定してください。

初回はRで次を実行します。インターネット接続が必要です。

```r
install.packages("JuliaConnectoR")
```

## 2　CSVから結果を作る

```r
source("run.R")
```

`connect.R` が同じフォルダの `Project.toml` と `Manifest.toml` に沿ってJuliaのパッケージを用意します。初回の準備には時間がかかります。`Starting Julia ...` のあと、次の表が出るまで待ちます。

```text
         n   P01   P02    P03 paired
correct 10 55.05 80.65 104.55  80.08
all     12 75.50 80.65  91.80  82.65
```

`rt_data.csv` の1行は1試行です。`correct` は正解だけ、`all` は誤答も含む全試行です。`n` は使った試行数、`P01` から `P03` は参加者ごとの差（ミリ秒）、`paired` はその3人分の平均です。P02は4回とも正解なので、どちらの行も同じ値になります。

## 3　Rに戻った値を使う

```r
round(results[, "paired"], 2)
round(results["all", "paired"] - results["correct", "paired"], 2)
```

全試行を使うと、3人の平均差は2.57ミリ秒大きくなります。`results` には丸める前の数値が残ります。

`rt.jl` に書いた関数だけを呼んでみましょう。引数の順は一致、不一致です。どちらもP01、P02、P03の順に並べます。

```r
cong <- c(505.35, 525.90, 479.80)
incong <- c(560.40, 606.55, 584.35)
gaps <- juliaCall("rt_gaps", cong, incong)
round(gaps, 2)
isTRUE(all.equal(gaps, incong - cong))
```

差は順に55.05、80.65、104.55ミリ秒です。最後が `TRUE` なら、Rで計算した差と一致しました。分析を終えたら `stopJulia()` を実行します。Rに戻した `results` はそのまま使えます。

## うまくいかないとき

- `run.R` が見つからないときは `getwd()` と `list.files()` で開いているフォルダを確かめます。
- 別のJulia環境に接続済みの場合は、新しいRセッションでこのフォルダを開き直します。
- `rt_gaps` が見つからないときは `source("run.R")` を実行します。接続後に `rt.jl` を読み込む操作もこのファイルに入っています。

[JuliaConnectoRの公式資料](https://cran.r-project.org/package=JuliaConnectoR)
