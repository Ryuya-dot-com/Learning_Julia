import { ms } from "./rt.js";

// 配布例では個人ごとの差は小数第2位までで表せる。JuliaとRで両方の出力を照合する。
export const estimates = {
  correct: { sd: "24.75", dz: "3.24", p: "0.0304", lower: "18.59", upper: "141.58" },
  all: { sd: "8.33", dz: "9.92", p: "0.0034", lower: "61.95", upper: "103.35" },
};

export function pairedExample(result, rule) {
  const values = result.people.map((p) => ms(p.gap)).join(", ");
  const mean = ms(result.paired);
  const { sd, dz, p, lower, upper } = estimates[rule];
  return {
    julia: `using Statistics, HypothesisTests
x = [${values}];
println(round.((mean(x), std(x)), digits=2))
println(round(mean(x) / std(x), digits=2))
test = OneSampleTTest(x);
println(round(pvalue(test), digits=4))
println(round.(confint(test), digits=2))`,
    r: `x <- c(${values})
round(c(mean(x), sd(x)), 2)
round(mean(x) / sd(x), 2)
test <- t.test(x, mu = 0)
round(test$p.value, 4)
round(test$conf.int[1:2], 2)`,
    juliaOutput: `(${mean}, ${sd})\n${dz}\n${p}\n(${lower}, ${upper})`,
    rOutput: `[1] ${mean} ${sd}\n[1] ${dz}\n[1] ${p}\n[1] ${lower} ${upper}`,
  };
}
