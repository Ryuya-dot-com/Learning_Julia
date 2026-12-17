// https://dataframes.juliadata.org/stable/man/split_apply_combine/
// https://docs.julialang.org/en/v1/base/base/#Base.@assert
export default {
  id: "readable-julia",
  title: "AIが書いた集計コードを読んで直す",
  tag: "変数名・集計の単位・時間の単位を点検し、修正前後の値を確かめる",
  reflection: {
    question: "後輩がこの表を見て「6行あるから6人です」と言いました。どの部分を見せて説明しますか？",
    answer: "参加者と条件の両方で分けた行と、表の先頭2行を見せます。同じP01が一致と不一致で1回ずつ現れます。1行は1人の1条件分で、この表の参加者は3人です。",
  },
  pages: [
    {
      t: "動いたコードをどこから読む？",
      b: [
        "AIに「正解した試行について、参加者ごとに一致・不一致それぞれの平均反応時間を出して」と頼んだとします。返ってきたコードを一緒に点検しましょう。このように他の人やAIが書いた処理を読み、意図と合うか確かめる作業がコードレビューです。",
        "まずコードを離れて、期待する表を言葉にします。参加者は3人、条件は2つ。練習用の表には全員が両条件で正解した試行があるので、平均は6つになるはずです。",
        "手元で試す場合は下のCSVを新しいフォルダに保存し、その場所でJuliaを起動します。初回は `julia>` で `import Pkg; Pkg.activate(\".\"); Pkg.add([\"CSV\", \"DataFrames\"])` を実行します。次回からは `import Pkg; Pkg.activate(\".\")` で同じ環境に戻れます。",
      ],
      download: { path: "data/rt_data.csv", label: "反応時間の表を保存（rt_data.csv）" },
      code: `using CSV, DataFrames, Statistics
trials = CSV.read("rt_data.csv", DataFrame)
a = trials[trials.correct, :]
b = combine(groupby(a, :cond), :rt => mean => :m)
println(size(a))
println(size(b))`,
      out: `(10, 4)
(2, 2)`,
      a: ["`size` の先頭は行数です。`a` は正解した10試行、`b` は2行です。計算は終わりましたが、3人のうち誰がどの値だったかは、この2行からは分かりません。", "まず上のコードをそのまま動かし、比較用に `b` を残します。次の例を見る前に、コードを別の行にコピーし、`a`、`b`、`:m` を自分で名付け直してみましょう。正解した試行か、何ごとの平均か、時間の単位は何か。3つの名前から読み取れるようにして、同じ名前を使う箇所をすべて書き換えます。計算方法はまだ変えません。"],
      rNote: "Rでも `group_by(cond)` だけで平均を求めると条件ごとに1行です。表の行数を予想しておけば、言語が変わっても同じ確認ができます。",
    },
    {
      t: "先に名前を直す",
      b: [
        "読みやすい名前を選ぶ目安は、代入する式を隠しても中身を説明できるかどうかです。次の例と自分の案を比べてみましょう。`correct_trials` は正解の試行、`by_condition` は条件別に分けた表、`avg_ms` はミリ秒単位の平均です。`nrow` は行数を返します。",
      ],
      code: `correct_trials = trials[trials.correct, :]
by_condition = groupby(correct_trials, :cond)
condition_means = combine(by_condition, :rt => mean => :avg_ms)
println(propertynames(condition_means))
println(nrow(condition_means))
println(b.m == condition_means.avg_ms)`,
      out: `[:cond, :avg_ms]
2
true`,
      a: [
        "`condition_means` に残るのは条件と平均の2列です。誰の記録かを表す `id` は、`groupby` で指定しなかったため、この集計結果には残りません。最後の行で元の `b.m` と新しい平均を比べています。行数も値も同じなので、次は集計方法を直します。",
        "次の問題では、グループを作る列を `group_cols` という変数にまとめます。入力欄を直すと、問題のコードにも反映されます。ブラウザでは入力した文字を照合します。実行して結果を確かめる場合は手元のJuliaを使います。",
      ],
    },
    {
      t: "1行の意味をコードに残す",
      b: [
        "グループを作る列を2つに増やし、参加者と条件の組を `by_person_condition` と名付けます。`sort!` でIDと条件の順に並べ、まずP01の一致条件を確かめましょう。`String` はここではIDと条件を文字列として表示するために使います。",
      ],
      code: `by_person_condition = groupby(correct_trials, [:id, :cond])
means = combine(by_person_condition, :rt => mean => :avg_ms)
sort!(means, [:id, :cond])
println(nrow(means))
println((String(means.id[1]), String(means.cond[1]), means.avg_ms[1]))`,
      out: `6
("P01", "cong", 505.35)`,
      fig: {
        src: "figures/review-keys.svg",
        alt: "条件だけの集計は2行。参加者と条件で分けると、P01、P02、P03の各人に一致と不一致が1行ずつあり、合計6行。",
        cap: "左は条件ごとに1行、右は参加者と条件の組ごとに1行です。どちらが目的に合うかを、依頼文の「参加者ごとに」で判断します。",
      },
      a: [
        "P01の一致条件の正解は512.5と498.2ミリ秒です。平均は505.35ミリ秒で先頭の値と一致します。行数に加えて、元の2件から値を一つ確かめられました。",
        "次に、この平均を秒でも表示します。元のミリ秒の列を残し、`transform` で新しい列を作ります。`ByRow` は1行ずつ処理する指定です。次の問題の `to_seconds` は、ミリ秒を表す数 `ms` を受け取り、秒に換算する関数です。1秒は1000ミリ秒です。",
      ],
    },
    {
      t: "元の列を残して単位を変える",
      b: ["`to_seconds` の中身を直接 `ByRow` に渡すこともできます。`ms -> ms / 1000` は、1つの値を受け取り1000で割る関数です。`avg_ms` と `avg_s` の列名を見れば、どちらが何の単位か分かります。"],
      code: `with_seconds = transform(means,
    :avg_ms => ByRow(ms -> ms / 1000) => :avg_s)
println((with_seconds.avg_ms[1], round(with_seconds.avg_s[1], digits = 5)))
println(propertynames(means))`,
      out: `(505.35, 0.50535)
[:id, :cond, :avg_ms]`,
      a: ["`with_seconds` には両方の列があり、元の `means` は3列のままです。秒の値に1000を掛けたら、すべての行で元の値に戻るはずです。"],
      rNote: "同じ操作はRでは `with_seconds <- dplyr::mutate(means, avg_s = avg_ms / 1000)` です。名前に単位を残す習慣は両方で役立ちます。",
    },
    {
      t: "後から読み直せる検算を添える",
      b: [
        "`@assert` は条件が成立しないとその行で実行を止めます。`allunique` で参加者と条件の重複を調べ、行数と手計算した平均、単位を確かめます。小数の計算には、ごく小さな丸めの違いを許す `≈` を使います。",
      ],
      code: `@assert allunique(with_seconds, [:id, :cond])
@assert nrow(with_seconds) == 6
@assert means.avg_ms[1] ≈ (512.5 + 498.2) / 2
@assert with_seconds.avg_s .* 1000 ≈ means.avg_ms
println("6組のキーと単位を確認しました")`,
      out: "6組のキーと単位を確認しました",
      a: [
        "6行という数も、P01の値も、この練習用CSVでの期待値です。別の表ではそのまま使えません。重複がなく6行あっても、参加者の取り違えがあれば見落とします。点検したい項目に応じて確認を足します。",
        "AIに修正を頼むときも「入力は1試行1行、出力は参加者と条件ごとに1行。元のミリ秒列を残し、秒の列を追加。P01の一致条件で検算する」と書けます。返ってきたコードで、この約束をどの行が守っているか探してみてください。",
      ],
    },
  ],
  ex: [
    {
      k: "choice", afterPage: "動いたコードをどこから読む？",
      q: "`b` が2行になった理由を探すとき、最初に確認したい部分は？",
      opts: ["CSVのファイル名", "groupby に渡した列", "println を呼んだ回数"], ans: 1,
      hint: "どの行が同じグループに入るかを決める箇所です。",
      why: "条件だけで分けているため、参加者が違っても同じ条件なら一緒に平均されます。",
    },
    {
      k: "fill", afterPage: "先に名前を直す",
      q: "条件だけを使っている箇所を、参加者と条件の順で2つの列を指定する配列に直してください。列名は `:id` と `:cond` です。",
      code: `using CSV, DataFrames, Statistics
trials = CSV.read("rt_data.csv", DataFrame)
correct_trials = trials[trials.correct, :]
group_cols = 〔?〕
groups = groupby(correct_trials, group_cols)
group_means = combine(groups, :rt => mean => :avg_ms)
println(nrow(group_means))`,
      trials: true,
      before: "2", after: "6",
      initial: ":cond", show: "[:id, :cond]", accept: ["[:id, :cond]", "[:id,:cond]"], placeholder: "グループを作る列",
      hint: "列名をコンマで区切り、角かっこで囲みます。",
      why: "`[:id, :cond]` にすると、同じ人の同じ条件が一つの組です。3人と2条件がそろったこの表では6行になります。",
    },
    {
      k: "fill", afterPage: "1行の意味をコードに残す",
      q: "P01の2行で、AIが秒への換算に使った割り算を確認してください。505.35ミリ秒が0.50535秒になるように、割る数を整数で直します。",
      code: `using DataFrames
example_means = DataFrame(avg_ms = [505.35, 560.4])
to_seconds = ms -> ms / 〔?〕
with_seconds = transform(example_means,
    :avg_ms => ByRow(to_seconds) => :avg_s)
println(round(with_seconds.avg_s[1], digits = 5))`,
      before: "5.0535", after: "0.50535",
      initial: "100", show: "1000", accept: ["1000", "1_000"], placeholder: "ミリ秒を秒に換算するときの除数",
      hint: "1秒が何ミリ秒かを考えます。",
      why: "100で割ると5.0535です。1000で割ると元のミリ秒に戻す計算も一致します。",
    },
    {
      k: "choice", afterPage: "後から読み直せる検算を添える",
      q: "変数名だけを読みやすく書き換えた段階で、元の処理と比べるものは？",
      opts: ["コードの行数だけ", "変数名の長さだけ", "同じ入力での行数と値"], ans: 2,
      hint: "計算方法はまだ変えていない段階です。",
      why: "名前を付け直す作業と計算を変える作業を分ければ、どの修正で結果が変わったかをたどれます。",
    },
  ],
};
