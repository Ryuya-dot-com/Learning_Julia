// レッスン: 辞書と欠損値 — 対応表と「値がない」の扱い
// コード例・出力は Julia 1.12.5 で実測済み(2026-07-31)
export default {
  id: "dict-missing",
  title: "辞書と欠損値",
  tag: "対応表と「値がない」の扱い",
  reflection: {
    question: "`[500, missing, 700]` で記録のある試行だけを平均するとき、分母はいくつですか？",
    answer: "分母は2です。`using Statistics` のあとに `mean(skipmissing([500, missing, 700]))` と書くと600になります。欠けた1件を0として足すと分母も変わります。",
  },
  pages: [
    {
      t: "実データにつきものの2つの道具",
      b: [
        "条件名を調べる辞書（`Dict`）と、記録がないことを表す欠損値（`missing`）を使います。",
        "たとえば、表に `cong` とあったら、それが「一致」という条件だと分かる対応表があると便利です。反応時間が空欄のときには、平均をどう計算するかも決めます。",
      ],
    },
    {
      t: "辞書(Dict): 名前で引く対応表",
      b: [
        "辞書は「キー => 値」のペアを集めた対応表です。配列が「何番目」で取り出すのに対し、辞書は「名前」で取り出します。",
      ],
      code: `cond_name = Dict("cong" => "一致", "incong" => "不一致")
println(cond_name["incong"])`,
      out: "不一致",
      a: [
        "条件コードを日本語ラベルに変換するときや、参加者IDごとの設定を持つときに便利です。`=>` は「対応づける」の記号です。",
      ],
    },
    {
      t: "値が1つ欠けていると平均はどうなる？",
      rNote: "Rの `NA` に対応する値がJuliaの `missing` です。Rの `is.na(x)` のように要素ごとに欠損を調べるには `ismissing.(x)` と書きます。この例では2番目だけが `true` になります。",
      b: [
        "記録できなかった値を `missing` と書きます。反応時間が3件あり、真ん中だけが未記録です。このまま平均を計算するとどうなるでしょうか。",
      ],
      code: `using Statistics
x = [500.0, missing, 540.0]
println(mean(x))`,
      out: "missing",
      a: [
        "3件全部の平均は、真ん中の値がわからないので `missing` です。記録のある2件だけの平均なら、次の方法で計算できます。",
      ],
    },
    {
      t: "skipmissing で欠損を飛ばす",
      rNote: "Rの `mean(x, na.rm = TRUE)` に対応する式は `mean(skipmissing(x))` です。欠損を除いた値だけを `mean` に渡します。元の `x` は変わりません。",
      b: ["欠損を除いて計算したいときは、`skipmissing` で包んでから渡します。"],
      code: `using Statistics
x = [500.0, missing, 540.0]
println(mean(skipmissing(x)))`,
      out: "520.0",
      fig: {
        src: "figures/dict-lookup-skipmissing.svg",
        alt: "Dict（キーと値の対応表）と欠損値 missing の伝播・skipmissing による除外計算の比較図",
        cap: "左：辞書 Dict は番号ではなくキー（\"incong\"）で値（\"不一致\"）を引く。右：missing を含む配列の平均はそのままでは missing になり、skipmissing(x) で除けば 520.0（誤って0埋めすると 346.7 に歪む）。",
      },
      a: [
        "記録のある2件だけで計算すると、`(500 + 540) / 2` で520ミリ秒です。欠損を0と置くと、3で割ることになり、平均は約347ミリ秒に変わります。",
        "Juliaの対話画面で `sum([1, missing, 3])` と `sum(skipmissing([1, missing, 3]))` も試してみましょう。合計は順に `missing` と `4` です。",
      ],
    },
  ],
  ex: [
    {
      k: "choice",
      q: "このコードを実行すると何が表示されるでしょう?",
      code: `d = Dict("a" => 10, "b" => 20)
println(d["b"])`,
      opts: ["20", "10", "b"],
      ans: 0,
      why: "辞書はキーで値を引きます。`d[\"b\"]` はキー \"b\" に対応づけられた 20 を返します。",
      hint: "`=>` の左がキー(引くための名前)、右が値です。",
    },
    {
      k: "tf",
      q: "欠損値について、それぞれ正しいか判定しましょう。",
      items: [
        {
          s: "`missing` は 0 と同じ意味である",
          a: false,
          why: "0 は「値がゼロ」、missing は「値がない」。まったく別物です。0として扱うと平均がゆがみます。",
        },
        {
          s: "`skipmissing` は欠損を飛ばして計算するための道具である",
          a: true,
          why: "`mean(skipmissing(x))` のように包んで使い、欠損以外だけで計算します。",
        },
        {
          s: "欠損を含む配列の `mean` は missing を返す",
          a: true,
          why: "missingは計算に伝染します。だからこそ skipmissing が必要になるのでした。",
        },
      ],
      hint: "「わからない値を含む計算の結果は、わからない」がJuliaの立場でした。",
    },
    {
      k: "fill",
      q: "欠損を除いて平均を出します。空欄〔?〕に入る関数名を入力しましょう。",
      code: "mean(〔?〕(x))",
      accept: ["skipmissing"],
      show: "skipmissing",
      why: "`skipmissing(x)` が欠損を飛ばした中身を渡してくれるので、`mean` が計算できます。",
      hint: "skip(飛ばす)+ missing(欠損)をつなげた名前です。",
      placeholder: "関数名",
    },
    {
      k: "fill",
      q: "未記録の1件が、0ミリ秒の試行として平均に入っています。記録のある2件だけで平均を計算するよう、mean の中を直してください。",
      code: `using Statistics
rt = [480, missing, 540]
println(mean(〔?〕))`,
      initial: "coalesce.(rt, 0)", show: "skipmissing(rt)", accept: ["skipmissing(rt)"],
      before: "340.0", after: "510.0",
      placeholder: "欠損を飛ばして値を渡す式",
      hint: "`coalesce` はここで欠損を0に置き換えています。Rの `na.rm = TRUE` にあたる操作を使います。",
      why: "`skipmissing(rt)` を渡すと分母が3から2に変わり、合計1020を2で割ります。記録された0が含まれる場合は、0も1件として残ります。",
    },
  ],
};
