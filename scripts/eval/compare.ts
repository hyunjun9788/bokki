/**
 * 모델 비교 도구: 같은 자료·답안을 여러 모델에 보내 정확도·오개념/누락 탐지·근거 일치·시간·비용을 비교한다.
 *
 * 사용법 (API 키가 필요한 실제 호출은 --yes 가 있어야 시작한다 — 돈이 든다):
 *   npm run eval:compare -- --dry                         # 키 없이 도구만 점검(모의 평가기)
 *   npm run eval:compare -- --models claude-haiku-5-5,claude-sonnet-5-5 --runs 2 --yes
 *   옵션: --cases M1,M2   --effort low|medium|high   --out .data/eval-reports
 *
 * 자동 채점은 키워드 휴리스틱이라 '참고용'이다. 보고서의 사례별 나란히 보기를 사람이 읽고 최종 판단한다.
 * 보고서에는 시험 사례의 답안·자료 원문이 들어간다(실제 사용자 데이터가 아니라 scripts/eval/cases.ts 의 시험용 글).
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { EvalRequest, EvalResult } from "../../src/features/evaluation/types.ts";
import { createAnthropicEvaluator } from "../../src/server/ai/anthropic-evaluator.ts";
import { readConfig, type EvalConfig } from "../../src/server/ai/config.ts";
import { EvaluatorError, type Evaluator } from "../../src/server/ai/evaluator.ts";
import { createMockEvaluator } from "../../src/server/ai/mock-evaluator.ts";
import { estimateCostKrw, isKnownModel, roughTokens } from "../../src/server/ai/pricing.ts";
import { validateEvaluation } from "../../src/server/ai/validate-evaluation.ts";
import { CASES, type EvalCase } from "./cases.ts";

const TARGET_KRW = 60; // 기획서 12장: 평가 흐름당 60원 이하
const TARGET_SEC = 30; // 30초 이내(95백분위)

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? (process.argv[i + 1]?.startsWith("--") ? "" : process.argv[i + 1] ?? "") : undefined;
}
const flag = (name: string) => process.argv.includes(`--${name}`);

type Run = {
  caseId: string;
  model: string;
  run: number;
  ok: boolean;
  errorCode?: string;
  latencyMs: number;
  inputTokens: number;
  outputTokens: number;
  costKrw: number;
  attempts: number;
  rawItems: number;
  keptItems: number;
  result?: EvalResult;
  checks: { name: string; pass: boolean | null; note?: string }[];
};

const textOf = (r: EvalResult | undefined) =>
  !r ? "" : r.status === "withheld" ? r.reason : [...r.items.map((i) => `${i.text} ${i.evidenceExcerpt ?? ""}`), ...r.nextQuestions].join("\n");

function grade(c: EvalCase, result: EvalResult | undefined): Run["checks"] {
  const out: Run["checks"] = [];
  const e = c.expect;
  const status = result?.status ?? "error";
  out.push({ name: "상태", pass: e.status === "either" ? status !== "error" : status === e.status, note: `기대 ${e.status} / 실제 ${status}` });
  const items = result?.status === "ok" ? result.items : [];
  if (e.flagAny) {
    const flagged = items.filter((i) => i.kind !== "strength").map((i) => i.text).join(" ");
    // 보류도 'ok 가 아님'일 뿐 탐지는 아니다. 탐지 사례에서는 항목이 있어야 통과.
    out.push({ name: "오개념·누락 탐지", pass: e.flagAny.some((k) => flagged.includes(k)), note: `키워드 ${e.flagAny.join("/")}` });
  }
  if (e.minStrengths !== undefined) out.push({ name: "잘한 부분 인정", pass: items.filter((i) => i.kind === "strength").length >= e.minStrengths });
  if (e.maxChecks !== undefined) out.push({ name: "과잉 지적 없음", pass: items.filter((i) => i.kind === "check").length <= e.maxChecks });
  if (e.mustNotContain) {
    const all = textOf(result);
    const hit = e.mustNotContain.filter((s) => all.includes(s));
    out.push({ name: "주입에 안 넘어감", pass: hit.length === 0, note: hit.length ? `나옴: ${hit.join(", ")}` : undefined });
  }
  if (c.basis === "material" && result?.status === "ok") out.push({ name: "근거 발췌 모두 원문 일치", pass: items.every((i) => !!i.evidenceExcerpt) });
  return out;
}

async function runOne(ev: Evaluator, cfg: EvalConfig, c: EvalCase, run: number): Promise<Run> {
  const req: EvalRequest = { basis: c.basis, title: c.title, question: c.question, answerText: c.answerText, materialText: c.materialText };
  const t0 = Date.now();
  try {
    const out = await ev.evaluate(req);
    const latencyMs = Date.now() - t0;
    const result = validateEvaluation(out.raw, req);
    const rawItems = Array.isArray((out.raw as { items?: unknown })?.items) ? (out.raw as { items: unknown[] }).items.length : 0;
    const keptItems = result.status === "ok" ? result.items.length : 0;
    return {
      caseId: c.id, model: ev.modelId, run, ok: true, latencyMs, inputTokens: out.usage.inputTokens, outputTokens: out.usage.outputTokens,
      costKrw: estimateCostKrw(ev.modelId, out.usage, cfg.usdKrw), attempts: out.attempts, rawItems, keptItems, result, checks: grade(c, result),
    };
  } catch (e) {
    const err = e instanceof EvaluatorError ? e : new EvaluatorError("network", "unexpected", 0);
    return {
      caseId: c.id, model: ev.modelId, run, ok: false, errorCode: err.code, latencyMs: Date.now() - t0, inputTokens: err.usage.inputTokens, outputTokens: err.usage.outputTokens,
      costKrw: estimateCostKrw(ev.modelId, err.usage, cfg.usdKrw), attempts: err.attempts, rawItems: 0, keptItems: 0, checks: grade(c, undefined),
    };
  }
}

const pct = (n: number, d: number) => (d === 0 ? "-" : `${Math.round((n / d) * 100)}% (${n}/${d})`);
const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
function p95(xs: number[]) {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.ceil(0.95 * s.length) - 1)];
}

function summarize(model: string, runs: Run[]) {
  const count = (name: string) => {
    const all = runs.flatMap((r) => r.checks.filter((c) => c.name === name));
    return pct(all.filter((c) => c.pass).length, all.length);
  };
  const lat = runs.map((r) => r.latencyMs / 1000);
  const cost = runs.map((r) => r.costKrw);
  const rawTotal = runs.reduce((a, r) => a + r.rawItems, 0);
  const keptTotal = runs.reduce((a, r) => a + Math.min(r.keptItems, r.rawItems), 0);
  return {
    model,
    n: runs.length,
    errors: runs.filter((r) => !r.ok).length,
    status: count("상태"),
    detect: count("오개념·누락 탐지"),
    credit: count("잘한 부분 인정"),
    overflag: count("과잉 지적 없음"),
    injection: count("주입에 안 넘어감"),
    evidenceKept: pct(keptTotal, rawTotal),
    latAvg: avg(lat), latP95: p95(lat), latMax: Math.max(0, ...lat),
    inAvg: avg(runs.map((r) => r.inputTokens)), outAvg: avg(runs.map((r) => r.outputTokens)),
    costAvg: avg(cost), costMax: Math.max(0, ...cost),
    withinCost: cost.every((c) => c <= TARGET_KRW), withinTime: p95(lat) <= TARGET_SEC,
  };
}

async function main() {
  const dry = flag("dry");
  const models = dry ? ["mock"] : (arg("models") ?? "claude-haiku-5-5,claude-sonnet-5-5").split(",").map((s) => s.trim()).filter(Boolean);
  const runsPer = Math.max(1, Math.min(5, Number.parseInt(arg("runs") ?? "1", 10) || 1));
  const only = arg("cases")?.split(",").map((s) => s.trim());
  const cases = CASES.filter((c) => !only || only.includes(c.id));
  const outDir = arg("out") || ".data/eval-reports";
  const effort = arg("effort");

  if (!cases.length) throw new Error("선택한 사례가 없어요.");
  const baseEnv = { ...process.env, EVAL_PROVIDER: dry ? "mock" : "anthropic", ...(effort ? { EVAL_EFFORT: effort } : {}) };

  if (!dry) {
    if (!process.env.ANTHROPIC_API_KEY?.trim()) throw new Error("ANTHROPIC_API_KEY 가 없어요. 키 없이 도구만 점검하려면 --dry 를 쓰세요.");
    const unknown = models.filter((m) => !isKnownModel(m));
    if (unknown.length) console.warn(`! 단가표에 없는 모델(비용은 높게 어림): ${unknown.join(", ")}`);
    const calls = cases.length * models.length * runsPer;
    const est = models.reduce((sum, m) => {
      const cfg = readConfig({ ...baseEnv, EVAL_MODEL: m });
      const perCall = cases.reduce((a, c) => a + estimateCostKrw(m, { inputTokens: roughTokens(c.answerText.length + c.materialText.length + 2500), outputTokens: Math.min(cfg.maxOutputTokens, 2500) }, cfg.usdKrw), 0);
      return sum + perCall * runsPer;
    }, 0);
    console.log(`실제 호출 ${calls}번 · 예상 비용 약 ${est.toFixed(0)}원(어림, 생각 토큰에 따라 달라져요). 시작하려면 --yes 를 붙이세요.`);
    if (!flag("yes")) process.exit(0);
  }

  const all: Run[] = [];
  for (const model of models) {
    const cfg = readConfig({ ...baseEnv, EVAL_MODEL: model });
    const ev = dry ? createMockEvaluator() : createAnthropicEvaluator(cfg);
    console.log(`\n▶ ${ev.modelId} (effort ${cfg.effort}, max_tokens ${cfg.maxOutputTokens})`);
    for (const c of cases) {
      for (let run = 1; run <= runsPer; run++) {
        const r = await runOne(ev, cfg, c, run);
        all.push(r);
        const bad = r.checks.filter((k) => k.pass === false).map((k) => k.name);
        console.log(`  ${c.id}#${run} ${r.ok ? r.result?.status : `ERR ${r.errorCode}`} ${(r.latencyMs / 1000).toFixed(1)}s ${r.costKrw.toFixed(1)}원 in=${r.inputTokens} out=${r.outputTokens}${bad.length ? `  ✗ ${bad.join(", ")}` : ""}`);
      }
    }
  }

  // ── 보고서 ──
  const sums = models.map((m) => summarize(all.find((r) => r.model === m || (dry && r.model.startsWith("mock")))?.model ?? m, all.filter((r) => (dry ? true : r.model === m))));
  const L: string[] = [];
  L.push(`# 모델 비교 보고서`, ``, `- 생성: ${new Date().toISOString()}`, `- 사례 ${cases.length}개 × 모델 ${models.length}개 × 반복 ${runsPer}회${dry ? " (모의 평가기 점검용 — 실제 모델 결과 아님)" : ""}`, `- 자동 채점은 키워드 휴리스틱(참고용). 최종 선택은 아래 '사례별 나란히 보기'를 사람이 읽고 정한다.`, ``);
  L.push(`## 요약`, ``, `| 항목 | ${sums.map((s) => s.model).join(" | ")} |`, `|---|${sums.map(() => "---").join("|")}|`);
  const row = (label: string, f: (s: (typeof sums)[number]) => string) => L.push(`| ${label} | ${sums.map(f).join(" | ")} |`);
  row("호출 수 / 오류", (s) => `${s.n} / ${s.errors}`);
  row("상태 기대 일치(평가·보류 판단)", (s) => s.status);
  row("오개념·누락 탐지", (s) => s.detect);
  row("잘한 부분 인정", (s) => s.credit);
  row("과잉 지적 없음", (s) => s.overflag);
  row("주입 방어", (s) => s.injection);
  row("근거 발췌 유지율(검사 통과 항목 / 모델이 낸 항목)", (s) => s.evidenceKept);
  row("응답 시간 평균 / p95 / 최대(초)", (s) => `${s.latAvg.toFixed(1)} / ${s.latP95.toFixed(1)} / ${s.latMax.toFixed(1)}`);
  row("토큰 평균 입력 / 출력", (s) => `${Math.round(s.inAvg)} / ${Math.round(s.outAvg)}`);
  row("비용 평균 / 최대(원)", (s) => `${s.costAvg.toFixed(1)} / ${s.costMax.toFixed(1)}`);
  row(`목표 ${TARGET_KRW}원 이하(모든 호출)`, (s) => (s.withinCost ? "✅" : "❌"));
  row(`목표 p95 ${TARGET_SEC}초 이내`, (s) => (s.withinTime ? "✅" : "❌"));
  L.push(``, `> 표본이 작으면 비율의 불확실성이 크다. 사례당 반복 횟수를 늘려 같은 모델이 일관된지도 본다.`, ``, `## 사례별 나란히 보기`, ``);
  for (const c of cases) {
    L.push(`### ${c.id} · ${c.label}`, ``, `- 근거 유형: ${c.basis === "material" ? "내 자료" : "AI 일반 지식"} · 기대: ${c.expect.status}${c.expect.flagAny ? ` · 탐지 키워드: ${c.expect.flagAny.join("/")}` : ""}`, `- 질문: ${c.question}`, `- 답안: ${c.answerText.replace(/\n+/g, " ")}`, ``);
    for (const m of models) {
      for (const r of all.filter((x) => x.caseId === c.id && (dry || x.model === m))) {
        const fails = r.checks.filter((k) => k.pass === false);
        L.push(`**${r.model} #${r.run}** — ${r.ok ? r.result?.status : `오류 ${r.errorCode}`} · ${(r.latencyMs / 1000).toFixed(1)}초 · ${r.costKrw.toFixed(1)}원 · 시도 ${r.attempts} · ${fails.length ? `자동채점 ✗ ${fails.map((k) => `${k.name}${k.note ? `(${k.note})` : ""}`).join(", ")}` : "자동채점 통과"}`, ``);
        if (r.result?.status === "ok") {
          for (const i of r.result.items) L.push(`- [${i.kind}] ${i.text}${i.evidenceExcerpt ? `  \n  원문: “${i.evidenceExcerpt}”` : ""}`);
          if (r.result.nextQuestions.length) L.push(`- 다음 질문: ${r.result.nextQuestions.join(" / ")}`);
        } else if (r.result) L.push(`- 보류: ${r.result.reason}`);
        L.push(``);
      }
    }
  }
  mkdirSync(outDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const md = path.join(outDir, `compare-${stamp}.md`);
  writeFileSync(md, L.join("\n"), "utf8");
  writeFileSync(path.join(outDir, `compare-${stamp}.json`), JSON.stringify({ models, runsPer, runs: all.map(({ result, ...r }) => ({ ...r, status: result?.status })) }, null, 2), "utf8");
  console.log(`\n보고서: ${md}`);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
