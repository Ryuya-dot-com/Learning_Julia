import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const read = (path) => readFileSync(join(ROOT, path), "utf8");

describe("P0〜P1の横断実行契約", () => {
  const shared = read("scripts/p0-p1-contracts.jl");
  const batch = read("scripts/batch-csv-io-check.jl");
  const fitting = read("scripts/distribution-fit-check.jl");
  const structure = read("scripts/distribution-structure-check.jl");
  const pipeline = read("scripts/p0-p1-pipeline-check.jl");

  it("個別検証と統合検証が同じ実装契約を使う", () => {
    for (const source of [batch, fitting, structure, pipeline]) {
      expect(source).toContain('include(joinpath(@__DIR__, "p0-p1-contracts.jl"))');
      expect(source).toContain("using .P0P1Contracts");
    }
    for (const symbol of [
      "discover_csvs",
      "load_trials",
      "write_new_csv",
      "fit_checked",
      "fit_uncensored_checked",
      "replicate_summaries",
      "checked_mvnormal",
    ]) {
      expect(shared).toContain(symbol);
    }
  });

  it("打切りflagを通常のfitへ黙って渡さない", () => {
    expect(shared).toContain("any(censored_flags)");
    expect(shared).toContain("観測規則を含む専用尤度が必要です");
    expect(pipeline).toContain("censored_copy[1] = true");
    expect(pipeline).toContain("@test_throws ArgumentError fit_uncensored_checked");
  });

  it("入力から予測診断とforward観測設計までを一時directoryで結ぶ", () => {
    for (const contract of [
      "mktempdir() do project_dir",
      "load_trials(raw_dir)",
      "fit_uncensored_checked",
      "replicate_summaries",
      "truncated(fitted",
      "censored(fitted",
      "forward observation design only; no censored-data estimation",
      "input_file_audit.csv",
      "model_diagnostics.csv",
      "observation_design.csv",
      "run_manifest.csv",
      "raw_hashes ==",
      "P0_P1_PIPELINE_CHECK_PASS",
    ]) {
      expect(pipeline).toContain(contract);
    }
  });

  it("本編の公開検査とロードマップのNOW gateへ接続する", () => {
    const runner = read("scripts/run-numeric-checks.jl");
    const deploy = read(".github/workflows/deploy.yml");
    const roadmap = read("validation/maintenance-roadmap.html");
    expect(runner).toContain('"scripts/p0-p1-pipeline-check.jl"');
    expect(deploy).toContain("scripts/run-numeric-checks.jl --public");
    expect(roadmap).toContain("P0_P1_PIPELINE_CHECK_PASS");
    expect(roadmap).toContain("複数CSVからfit・予測診断・forward観測設計・監査済み出力");
  });

  it("NB2は単独で開け、研究データを渡すときの保存と入力の確認もわかる", () => {
    const nb1 = read("public/notebooks/nb1-data.jl");
    const nb2 = read("public/notebooks/nb2-stats.jl");
    expect(nb1).toContain("出力ファイルと一緒に、列名と型、1行の意味、入力元、処理の記録");
    expect(nb1).toContain("保存先を指定し、ファイルから読み直します");
    expect(nb2).toContain("NB1を実行していなくても始められます");
    expect(nb2).toContain("入力元、列名と型、行数、各行を識別する番号に重複がないか");
  });
});
