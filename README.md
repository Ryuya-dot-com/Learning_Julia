# はじめてのJulia — 研究室のためのプログラミング入門

実験の反応時間を例に、Juliaの書き方とデータの読み方を学ぶ日本語の自習教材です。[教材を開く](https://ryuya-dot-com.github.io/Learning_Julia/)

ブラウザでは、コードの結果を予想してから表示例と比べ、練習問題に答えます。読むだけならインストールは不要です。自分でコードを実行するときはPCにJuliaを入れます。進みぐあいは画面の再読み込みでリセットされます。

## どこから始める？

- **プログラミングが初めての方**は、[画面に文字を表示する](https://ryuya-dot-com.github.io/Learning_Julia/#lesson/julia-introduction)ところから始めます。配列や関数に慣れたら、5回分の反応時間の平均を求めてみましょう。
- **Rを使ったことがある方**は、[Rから始めるJulia](https://ryuya-dot-com.github.io/Learning_Julia/#course/r-first)で、代入、ベクトル、欠損値、CSVの読み込み、条件別の集計を学べます。RとJuliaを接続する準備は不要です。
- **手元で試す方**は、[Juliaをインストール](https://ryuya-dot-com.github.io/Learning_Julia/#lesson/local-environment)し、[反応時間](public/data/rt_data.csv)と[参加者情報](public/data/participants.csv)の練習用CSVを使ってください。演習ノートはJuliaでPlutoを起動して開きます。

例えば、Rで `mean(x, na.rm = TRUE)` と書いていた計算をJuliaで試してみましょう。

```julia
using Statistics
x = [500.0, missing, 540.0]
println(mean(skipmissing(x)))
```

記録のある2件の平均は `520.0` ミリ秒です。`missing` を0に置き換えると、3件の平均になり、答えが変わります。

## このリポジトリの収録内容

全70レッスン・286問・演習ノート8本を収録しています。公開サイトで利用できる範囲は[学習ロードマップ](https://ryuya-dot-com.github.io/Learning_Julia/roadmap.html)で確認できます。

| 学ぶ範囲 | 内容 |
|---|---|
| 番号付き全37レッスン | 文法、データ操作、可視化、統計的推論、回帰、測定、研究計画 |
| 中級編8本 | 高速化、並列計算、自作の尤度関数、機械学習 |
| 上級編8本 | 動的モデル、シミュレーション、階層モデル、計算結果の診断 |
| 連携5本 | R・Stan・Pythonとのデータの受け渡し |
| 補講12本 | エラーの読み方、複数CSV入出力、分布選択・推定・予測診断、観測境界・依存・混合生成、再現可能な研究など |

教材を編集する方は[レッスンの追加と検証の手順](CONTRIBUTING.md)をご覧ください。

## ライセンス

| 対象 | ライセンス |
|---|---|
| コード(`src/` のUI・ロジック、ビルド設定) | [MIT](LICENSE) |
| レッスン本文・演習問題(`src/data/` のテキスト) | [CC BY 4.0](LICENSE-CONTENT) |

教材テキストを再利用する場合は、クレジットとして `Ryuya-dot-com` を表示してください。
