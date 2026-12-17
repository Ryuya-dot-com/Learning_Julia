import { eyePractice } from "../../eyePractice.js";

export default eyePractice({
  id: "reading-times",
  title: "英文読解の初回注視と読み戻り",
  tag: "飛ばした語、後で戻った語、測れなかった語を区別する",
  reflection: {
    question: "最初に飛ばし、後で180 ms注視した語の初回注視時間と総注視時間は？",
    answer: "初回通過に限った初回注視時間は未定義で、再読を含む総注視時間は180 msです。最初に見なかったことと最後まで見なかったことを分けます。",
  },
  pages: [
    {
      t: "一度目に単語を飛ばしたら",
      b: [
        "日本人英語学習者の英文読解コーパスTECOの表2を手がかりに、架空の5人が同じ単語を読んだときの情報を整理します。例は論文の実データではありません。",
        "初回通過は最初に順方向に読み進むときです。読み飛ばしを表す `skip` は、飛ばしたら1、注視したら0、計測できなければ `missing`。初回通過で最初に注視した長さを `ffd`（ms）とします。",
        "Juliaの標準ライブラリだけで試せます。同じセッションで順に入力するか、保存先で `include(\"reading-times.jl\")` と入力します。",
      ],
      code: `using Statistics
skip = [0, 1, 0, 1, missing]
ffd = [200, missing, 240, missing, missing]
println(100 * mean(skipmissing(skip)))
println(mean(skipmissing(ffd)))`,
      out: `50.0
220.0`,
      a: ["飛ばしたのは判定できた4人中2人。初回注視時間の平均は、初回通過でその語を注視した2人について220 msです。2・4人目は定義できず、5人目は記録不足です。"],
      rNote: "同じNAでも理由を残すには、読み飛ばしの列も一緒に持ちます。",
      rCode: `skip <- c(0, 1, 0, 1, NA)
ffd <- c(200, NA, 240, NA, NA)
print(100 * mean(skip, na.rm = TRUE))
print(mean(ffd, na.rm = TRUE))`,
      readings: [
        {
          author: "Nahatame ほか（2024）Research Methods in Applied Linguistics 3(2), 100123",
          title: "TECO: An Eye-tracking Corpus of Japanese L2 English Learners’ Text Reading",
          url: "https://doi.org/10.1016/j.rmal.2024.100123",
          doi: "10.1016/j.rmal.2024.100123",
          guide: "表2でskip、ffd、gd、tfdを照合します。表4ではskipが407,115件、ffdが317,316件。各指標の定義に加えて裾を除く処理も違うので、この差から読み飛ばした件数を逆算できません。",
        },
      ],
    },
    {
      t: "初回通過の合計と、再読を含む合計",
      b: [
        "1人目は200 msと120 msの2回続けて見て、後でさらに100 ms戻りました。2人目は最初に飛ばし、後で180 msだけ見ました。3人目は240 msの1回だけ、4人目は最後まで見ていません。",
      ],
      code: `gd = [200 + 120, missing, 240, missing, missing]
tfd = [200 + 120 + 100, 180, 240, missing, missing]
println([mean(skipmissing(gd)), mean(skipmissing(tfd))])
println(count(!ismissing, tfd))`,
      out: `[280.0, 280.0]
3`,
      a: ["初回通過中の合計 `gd` は2人、総注視時間 `tfd` は一度でも注視した3人の平均です。偶然どちらも280 msですが、同じ人を比べていません。4人目の扱いはTECOの表4に合わせています。"],
      rNote: "NAを除いた後に、残った件数も出します。",
      rCode: `gd <- c(320, NA, 240, NA, NA)
tfd <- c(420, 180, 240, NA, NA)
print(c(mean(gd, na.rm = TRUE), mean(tfd, na.rm = TRUE)))
print(sum(!is.na(tfd)))`,
      fig: {
        src: "figures/reading-times.svg",
        alt: "1人目は初回通過に計320 ms、再読に100 ms、2人目は最初に飛ばして後で180 ms見た。",
        cap: "足し合わせる範囲を変えると、2人目が集計対象に入ります。",
      },
    },
    {
      t: "同じ人の中で読み戻りを比べる",
      b: ["両方の値がある人だけで、その語に戻った時間を計算します。`ismissing.(gd)` は欠測の位置で `true` を返します。`.!` で各判定を反転し、`.&` で2列の条件を組み合わせます。"],
      code: `ok = .!ismissing.(gd) .& .!ismissing.(tfd)
extra = tfd[ok] .- gd[ok]
println(findall(ok))
println(mean(extra))`,
      out: `[1, 3]
50.0`,
      a: [
        "1人目は100 ms、3人目は0 ms。2人の平均は50 msで、先ほどの平均同士の差0 msと異なります。ここでは再びその語を見た時間だけを数えました。",
        "その語を越えて右へ進むまでに別の語へ戻った時間も含めるなら、回帰経路時間という別の指標になります。初回通過の有無と、注視した場合の長さは別の問いとして扱いましょう。",
      ],
      rNote: "2列を同時に使うので、ここでは両方の値が必要です。",
      rCode: `ok <- complete.cases(gd, tfd)
print(which(ok))
print(mean(tfd[ok] - gd[ok]))`,
      relatedLesson: "visual-world",
    },
  ],
  ex: [
    {
      k: "choice",
      afterPage: "初回通過の合計と、再読を含む合計",
      q: "初回通過では飛ばし、後で見た人は誰ですか？",
      opts: ["1人目", "2人目", "5人目"],
      ans: 1,
      hint: "skipが1で、tfdに値があります。",
      why: "2人目は初回通過の時間が未定義ですが、全体では180 ms見ています。",
    },
    {
      k: "choice",
      afterPage: "同じ人の中で読み戻りを比べる",
      q: "平均同士の差が0 msなのに、個人ごとの変化の平均が50 msになる理由は？",
      opts: ["先に丸めたから", "単位が異なるから", "平均に含まれる人が違うから"],
      ans: 2,
      hint: "2人目がどちらに含まれるかを確認します。",
      why: "同じ人を同じ重みで比べると差の平均と平均の差は一致します。",
    },
  ],
});
