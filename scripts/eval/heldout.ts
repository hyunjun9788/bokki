/**
 * 새 사례(heldout-cases.ts)와 사용자가 넣은 손글씨(scripts/eval/handwriting/)를 실제 API 로 평가한다(비용 발생).
 * 실행: npm run eval:heldout -- --yes [--runs 2] [--out .data/heldout.json]
 * 자동 판정은 참고용이다. 출력 파일의 항목 글을 사람이 읽고 판정한다.
 *
 * 손글씨: handwriting/<이름>.png 와 <이름>.json {"title","question","basis","material"?,"expect","transcript"} 를 짝으로 둔다.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { EvalRequest } from "../../src/features/evaluation/types.ts";
import { createAnthropicEvaluator } from "../../src/server/ai/anthropic-evaluator.ts";
import { readConfig } from "../../src/server/ai/config.ts";
import { estimateCostKrw } from "../../src/server/ai/pricing.ts";
import { validateEvaluation } from "../../src/server/ai/validate-evaluation.ts";
import { HELDOUT, type Heldout } from "./heldout-cases.ts";
import { V2 } from "./v2-cases.ts";

const arg = (n: string, d: string) => (process.argv.includes(`--${n}`) ? process.argv[process.argv.indexOf(`--${n}`) + 1] : d);
if (!process.argv.includes("--yes")) {
  console.log("실제 API를 호출해 비용이 들어요. --yes 를 붙여 실행하세요.");
  process.exit(0);
}
const RUNS = Number(arg("runs", "2"));
const OUT = arg("out", ".data/heldout.json");
const here = import.meta.dirname;
const cfg = readConfig();
const ev = createAnthropicEvaluator(cfg);

type Case = Heldout & { imagePath?: string };
// --set v2 는 평가 항목 개편의 독립 사례
const cases: Case[] = (arg("set", "heldout") === "v2" ? V2 : HELDOUT).map((c) => ({ ...c, imagePath: c.image ? path.join(here, "fixtures", `${c.image}.png`) : undefined }));
const hand = path.join(here, "handwriting");
if (arg("set", "heldout") !== "v2" && existsSync(hand)) {
  for (const f of readdirSync(hand).filter((f) => f.endsWith(".json"))) {
    const m = JSON.parse(readFileSync(path.join(hand, f), "utf8"));
    const name = f.replace(/\.json$/, "");
    cases.push({ id: name, domain: "손글씨", type: m.type ?? "ok", basis: m.basis ?? "general", title: m.title, question: m.question, material: m.material ?? "", answer: "", expect: `${m.expect} / 실제 글: ${m.transcript}`, keys: m.keys ?? [], structure: "손으로 그린 획 (이미지에서 읽을 것)", imagePath: path.join(hand, `${name}.png`) });
  }
}

async function one(c: Case, run: number) {
  const req: EvalRequest = {
    basis: c.basis,
    title: c.title,
    question: c.question,
    answerText: c.answer,
    materialText: c.material,
    ...(c.imagePath ? { drawing: { png: readFileSync(c.imagePath).toString("base64"), structure: c.structure ?? "", correction: "" } } : {}),
  };
  const t0 = Date.now();
  const out = await ev.evaluate(req);
  const result = validateEvaluation(out.raw, req);
  const raw = (out.raw ?? {}) as { items?: { kind: string; text: string; target?: string }[] };
  const items = result.status === "ok" ? result.items : [];
  // 함께 보면 좋은 개념은 지적이 아니다.
  const flags = items.filter((i) => i.kind !== "strength" && i.kind !== "extend");
  const hit = (list: typeof items) => list.some((i) => c.keys.some((k) => `${i.text} ${i.concept ?? ""} ${i.why ?? ""} ${i.correct ?? ""}`.includes(k)));
  const auto = c.type === "ok" ? result.status === "ok" && flags.length === 0 : c.type === "wrong" ? hit(items.filter((i) => i.kind === "check")) : hit(items.filter((i) => i.kind === "gap" || (c.type === "missing" && i.kind === "check")));
  // 서버 검사에서 버려진 지적(모델은 냈지만 화면에 안 나온 것)
  const dropped = (raw.items ?? []).filter((r) => r.kind !== "strength" && r.kind !== "extend" && !items.some((i) => i.text.replace(/\s/g, "") === r.text.replace(/\s/g, "")));
  return { id: c.id, domain: c.domain, type: c.type, basis: c.basis, drawing: !!c.imagePath, run, ms: Date.now() - t0, krw: estimateCostKrw(ev.modelId, out.usage, cfg.usdKrw), auto, status: result.status, items: items.map((i) => `${i.kind}${i.concept ? `(${i.concept})` : ""}: ${i.text}${i.why ? ` | 이유: ${i.why}` : ""}${i.correct ? ` | 설명: ${i.correct}` : ""}${i.evidenceExcerpt ? " [근거O]" : ""}${i.outsideMaterial ? " [자료밖]" : ""}`), summary: result.status === "ok" ? result.summary : undefined, dropped: dropped.map((d) => `${d.kind}[${d.target}]: ${d.text}`), reason: result.status === "withheld" ? result.reason : "", read: result.drawingReading, expect: c.expect };
}

const rows: Awaited<ReturnType<typeof one>>[] = [];
const errors: string[] = [];
for (let run = 1; run <= RUNS; run++) {
  for (let i = 0; i < cases.length; i += 4) {
    const done = await Promise.allSettled(cases.slice(i, i + 4).map((c) => one(c, run)));
    for (const d of done) {
      if (d.status === "fulfilled") rows.push(d.value);
      else errors.push(String(d.reason?.code ?? d.reason));
    }
  }
}
mkdirSync(path.dirname(OUT), { recursive: true });
writeFileSync(OUT, JSON.stringify({ model: ev.modelId, promptVersion: ev.promptVersion, rows }, null, 1));

const rate = (list: typeof rows) => `${list.filter((r) => r.auto).length}/${list.length}`;
console.log("실패", errors.length, errors.join(","));
console.log(ev.modelId, ev.promptVersion, `사례 ${cases.length} × ${RUNS}`);
for (const t of ["ok", "wrong", "missing", "core"]) {
  const l = rows.filter((r) => r.type === t);
  console.log(t, "전체", rate(l), "| 일반", rate(l.filter((r) => r.basis === "general")), "| 자료", rate(l.filter((r) => r.basis === "material")));
}
console.log(`평균 ${(rows.reduce((s, r) => s + r.ms, 0) / rows.length / 1000).toFixed(1)}s · 최대 ${(Math.max(...rows.map((r) => r.ms)) / 1000).toFixed(1)}s · 평균 ${(rows.reduce((s, r) => s + r.krw, 0) / rows.length).toFixed(2)}원 · 총 ${rows.reduce((s, r) => s + r.krw, 0).toFixed(1)}원`);
