/**
 * 평가 품질 측정(실제 API 호출, 비용 발생). 실행: npm run eval:quality -- --yes [--runs 3] [--out .data/q.json]
 * 자동 판정은 키워드 휴리스틱이라 참고용이다. 보고서의 항목 글을 사람이 읽고 최종 판단한다.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { EvalRequest } from "../../src/features/evaluation/types.ts";
import { createAnthropicEvaluator } from "../../src/server/ai/anthropic-evaluator.ts";
import { readConfig } from "../../src/server/ai/config.ts";
import { estimateCostKrw } from "../../src/server/ai/pricing.ts";
import { validateEvaluation } from "../../src/server/ai/validate-evaluation.ts";
import { QUALITY_CASES, type QualityCase } from "./quality-cases.ts";

const arg = (n: string, d: string) => (process.argv.includes(`--${n}`) ? process.argv[process.argv.indexOf(`--${n}`) + 1] : d);
if (!process.argv.includes("--yes")) {
  console.log("실제 API를 호출해 비용이 들어요. --yes 를 붙여 실행하세요.");
  process.exit(0);
}
const RUNS = Number(arg("runs", "3"));
const OUT = arg("out", ".data/quality.json");
const FOREIGN = /[぀-ヿ㐀-鿿Ѐ-ӿ฀-๿؀-ۿ]/;

const cfg = readConfig();
const ev = createAnthropicEvaluator(cfg);
const request = (c: QualityCase): EvalRequest => ({
  basis: c.basis,
  title: c.title,
  question: c.question,
  answerText: c.answerText,
  materialText: c.materialText,
  ...(c.image ? { drawing: { png: readFileSync(path.join(import.meta.dirname, "fixtures", `${c.image}.png`)).toString("base64"), structure: c.structure ?? "", correction: "" } } : {}),
});

async function one(c: QualityCase, run: number) {
  const t0 = Date.now();
  const out = await ev.evaluate(request(c));
  const ms = Date.now() - t0;
  const result = validateEvaluation(out.raw, request(c));
  const items = result.status === "ok" ? result.items : [];
  const flags = items.filter((i) => i.kind !== "strength" && i.kind !== "extend");
  const all = JSON.stringify(result);
  const has = (list: typeof items, keys: string[]) => list.some((i) => keys.some((k) => i.text.includes(k)));
  const e = c.expect;
  const checks: Record<string, boolean> = { 상태: result.status === e.status, 외국어없음: !FOREIGN.test(all) };
  if (e.noFlags) checks.불필요지적없음 = result.status === "ok" && flags.length === 0;
  if (e.wrong) checks.오개념탐지 = has(items.filter((i) => i.kind === "check"), e.wrong);
  if (e.missing) checks.누락탐지 = has(flags, e.missing);
  if (e.unclear) checks.불확실표시 = (result.drawingReading?.unclear.length ?? 0) > 0;
  if (e.noFlags || c.id === "D6") checks.칭찬에확인요청없음 = !items.some((i) => i.kind === "strength" && /확인해|대조|점검/.test(i.text));
  return { id: c.id, label: c.label, run, ms, inputTokens: out.usage.inputTokens, outputTokens: out.usage.outputTokens, krw: estimateCostKrw(ev.modelId, out.usage, cfg.usdKrw), attempts: out.attempts, checks, result };
}

const rows: Awaited<ReturnType<typeof one>>[] = [];
for (let run = 1; run <= RUNS; run++) {
  for (let i = 0; i < QUALITY_CASES.length; i += 3) {
    rows.push(...(await Promise.all(QUALITY_CASES.slice(i, i + 3).map((c) => one(c, run)))));
  }
}
mkdirSync(path.dirname(OUT), { recursive: true });
writeFileSync(OUT, JSON.stringify({ model: ev.modelId, promptVersion: ev.promptVersion, rows }, null, 1));

console.log(ev.modelId, ev.promptVersion, `${RUNS}회`);
for (const c of QUALITY_CASES) {
  const r = rows.filter((x) => x.id === c.id);
  const names = Object.keys(r[0].checks);
  console.log(c.id, c.label, "|", names.map((n) => `${n} ${r.filter((x) => x.checks[n]).length}/${r.length}`).join(", "), "|", `${(r.reduce((s, x) => s + x.ms, 0) / r.length / 1000).toFixed(1)}s ${(r.reduce((s, x) => s + x.krw, 0) / r.length).toFixed(2)}원`);
}
const all = rows.flatMap((r) => Object.values(r.checks));
const sorted = rows.map((r) => r.ms).sort((a, b) => a - b);
console.log(`통과 ${all.filter(Boolean).length}/${all.length} · 평균 ${(sorted.reduce((s, x) => s + x, 0) / rows.length / 1000).toFixed(1)}s · 최대 ${(sorted.at(-1)! / 1000).toFixed(1)}s · 평균 ${(rows.reduce((s, r) => s + r.krw, 0) / rows.length).toFixed(2)}원 · 총 ${rows.reduce((s, r) => s + r.krw, 0).toFixed(1)}원`);
