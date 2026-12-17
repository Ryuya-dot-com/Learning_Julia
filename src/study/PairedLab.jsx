import { CodeBlock, T } from "../components.jsx";
import ConsoleScreen from "../ConsoleScreen.jsx";
import { estimates, pairedExample } from "./paired.js";
import { ms, rules } from "./rt.js";

export default function PairedLab({ results, rule }) {
  const result = results[rule];
  const { sd, dz, p, lower, upper } = estimates[rule];
  const code = pairedExample(result, rule);
  const other = rule === "correct" ? "all" : "correct";
  return (
    <details className="space-y-3">
      <summary>発展実習　個人差と平均差の信頼区間を読む</summary>
      <p>同じ3人でも、どの試行を使うかで差のばらつきはどれくらい変わるでしょうか。手元で計算するときは、報告を先に保存してください。</p>
      <h3 className="font-bold">1　参加者ごとに差を求める</h3>
      <p>今回の計画は「{rules[rule]}」です。{result.n}試行から求めた「不一致 − 一致」は、P01から順に{result.people.map((person) => ms(person.gap)).join("、")}ミリ秒です。これを順番に並べて <code>x</code> と呼びます。</p>
      <p>平均は{ms(result.paired)}ミリ秒、差の散らばりを表す標本標準偏差は{sd}ミリ秒です。「{rules[other]}」なら、平均は{ms(results[other].paired)}ミリ秒、標準偏差は{estimates[other].sd}ミリ秒です。</p>
      <h3 className="font-bold">2　差の大きさを2通りの尺度で読む</h3>
      <p>平均差をミリ秒で示すと、どれくらい余分に時間がかかったかが分かります。もう一つの表し方が、平均差を3人の差の標準偏差で割った効果量 <i>d</i><sub>z</sub> です。今回の値は <strong>{dz}</strong> で、単位はありません。</p>
      <details>
        <summary>平均差が近くても、効果量が大きく変わるのはなぜ？</summary>
        <p>全試行を使うと3人の差が近づきます。割る数が小さくなるため、標準化した差は正解のみの{estimates.correct.dz}から全試行の{estimates.all.dz}に変わります。3人では1人の値にも左右されるので、元の単位と個人ごとの値も一緒に読みましょう。</p>
        <a href="https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2013.00863/full" target="_blank" rel="noopener noreferrer">対応のある効果量の解説（Lakens, 2013・英語）</a>
      </details>
      <h3 className="font-bold">3　同じ人の差を使って検定と区間推定を試す</h3>
      <p><strong>ここからは計算の練習です。</strong> 参加者ごとの差が互いに独立で、同じ正規分布から得られたと仮定します。3人だけで分布の形を判断するのは難しいので、実習の報告は3人の結果に限ります。</p>
      <p>対応のあるt検定では、3つの差を使って、母集団での平均差が0という仮説を調べます。両側のp値は <strong>{p}</strong> です。仮説と前提が成り立つとき、今回と同じかそれ以上に絶対値の大きなt値が得られる確率です。</p>
      <p>平均差の95%信頼区間は <strong>{lower}〜{upper}ミリ秒</strong> です。この前提で標本を何度も取り直し、毎回同じ方法で区間を作ると、その約95%が母集団の平均差を含みます。個人の反応時間が入る範囲とは区別します。</p>
      <details>
        <summary>Juliaで計算して画面と照合する</summary>
        <p><T>初回は `pkg&gt;` で `add HypothesisTests` を実行し、Backspaceで `julia&gt;` に戻ります。`OneSampleTTest` に1人ずつの差を渡します。`round.` はかっこの中の各値を丸める書き方です。</T></p>
        <CodeBlock code={code.julia} />
        <ConsoleScreen name={"julia-" + rule} />
      </details>
      <details>
        <summary>Rで計算して画面と照合する</summary>
        <p><T>Rでも同じ順番で3人の差を `x` に入れます。`t.test(x, mu = 0)` は差の平均を0と比較します。`conf.int[1:2]` で区間の下限と上限を取り出します。</T></p>
        <CodeBlock code={code.r} lang="R" />
        <ConsoleScreen name={"r-" + rule} />
      </details>
      <a href="https://www.itl.nist.gov/div898/handbook/prc/section3/prc311.htm" target="_blank" rel="noopener noreferrer">対応のあるt検定の計算式（NIST・英語）</a>
      <h3 className="font-bold">4　試行ごとの記録を残すには？</h3>
      <p>元の表に戻り、同じ人の回答を見分ける列を探してみましょう。1人に何行あっても、その人に共通する特徴があります。</p>
      <details>
        <summary>混合効果モデルの式で確かめる</summary>
        <p><T>参加者を見分ける列は `id` です。一致を0、不一致を1とした列を `condition` とすると、`(1 + condition | id)` は、基準の速さと条件差の両方が参加者ごとに変わることを表します。</T></p>
        <p>この3人だけで個人差の分布を推定するのは難しいので、次のレッスンでは60人分の模擬データを使います。</p>
        <a href="#lesson/mixed-models">参加者と項目の違いを混合効果モデルで学ぶ →</a>
      </details>
    </details>
  );
}
