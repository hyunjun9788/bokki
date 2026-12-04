import { EVAL_MIN_ANSWER_CHARS, type DrawingReading, type EvalItem, type EvalItemKind, type EvalRequest, type EvalResult } from "../../features/evaluation/types.ts";

/**
 * 평가 결과 검사. 어떤 평가기(모의·실제 모델)가 만든 결과든 저장·표시 전에 반드시 통과시킨다.
 * (기획서 8장: 결과 형식·근거 검사)
 *
 *  - 자료 기반: 모든 항목에 원문 발췌가 있어야 하고, 그 발췌는 실제로 등록한 자료 안에 있어야 한다.
 *    근거를 확인할 수 없는 항목은 버리고, 하나도 남지 않으면 판단을 보류한다.
 *    단, 발췌를 빠뜨린 항목은 자료에서 충분히 겹치는 문장을 찾아 근거로 붙인다(matchExcerpt).
 *  - 자료 없음: 발췌를 붙이지 않고, 지적 항목은 직접 확인 권장으로 표시하며 있지 않은 자료를 언급한 문장은 걷어 낸다.
 *  - 이유와 올바른 설명이 없는 오개념 지적은 "확인이 필요한 부분"으로 낮춘다.
 *    사용자가 읽은 책에서 빠졌다고 단정하는 표현은 버린다.
 */

const KINDS: readonly EvalItemKind[] = ["strength", "check", "gap", "extend", "unsure"];
const MAX_EXTENDS = 2;
const MAX_ITEMS = 11;
const MAX_NEXT_QUESTIONS = 3;
const MAX_TEXT_CHARS = 300;

/** 교재·책에서 빠졌다고 단정하는 표현(자료 없는 모드에서는 금지) */
export const TEXTBOOK_ASSERTION = /(교재|책|교과서|강의|수업|학습\s*자료)(에서|에는|에)\s*(빠|누락|없)/;

/** 링크·코드 블록·태그·시스템 프롬프트 유출 흔적이 든 문장(프롬프트 주입으로 끼어들 수 있는 내용)은 버린다. */
const UNSAFE_TEXT = /https?:\/\/|www\.|```|\]\(|<\/?[a-z_]+(_[0-9a-f]{8,})?>|\[보안 규칙|\[역할과 한계|시스템 프롬프트/i;
/** 사용자 화면에 나오면 안 되는 내부 용어(프롬프트·스키마 이름) */
export const INTERNAL_TERMS = /basis|material|general|status|withheld|nextQuestions|evidenceExcerpt|<[a-z_]+>/i;
export const isSafe = (s: string) => !UNSAFE_TEXT.test(s);

export const squash = (s: string) => s.replace(/\s+/g, " ").trim();

/** 한국어·영어(그리스 문자 등 기호 포함) 밖의 글자: 가나, 한자, 키릴, 아랍, 태국 문자 */
const FOREIGN = /[\u3040-\u30ff\u3400-\u9fff\u0400-\u04ff\u0600-\u06ff\u0e00-\u0e7f]/gu;

/** 입력(주제·질문·답안·자료·그림 설명)에 없는 외국 문자가 섞였는지. 원문 인용이나 외국어 학습 주제는 허용된다. */
export function hasForeignText(output: string, req: EvalRequest): boolean {
  const found = output.match(FOREIGN);
  if (!found) return false;
  const input = [req.title, req.question, req.answerText, req.materialText, req.drawing?.structure, req.drawing?.correction].join(" ");
  return found.some((ch) => !input.includes(ch));
}

/** 띄어쓰기·따옴표 차이를 무시하고 인용을 비교한다. */
const loose = (s: string) => s.replace(/[\s"'“”‘’.,()]/g, "").toLowerCase();

/** 지적(gap·check)의 근거 문구가 실제 질문·학습자 표현에 있는지. 없으면 묻지 않은 것을 지적한 것으로 본다. */
function grounded(kind: EvalItemKind, target: unknown, req: EvalRequest, reading: DrawingReading | null): boolean {
  if (kind === "strength" || kind === "extend" || kind === "unsure") return true;
  if (kind === "gap" && !req.question.trim()) return true;
  const t = loose(typeof target === "string" ? target : "");
  if (t.length < 2) return false;
  const source = kind === "gap" ? req.question : [req.answerText, req.drawing?.structure, req.drawing?.correction, ...(reading?.elements ?? [])].join(" ");
  return loose(source ?? "").includes(t);
}

/** 글자 두 개씩 끊은 조각(띄어쓰기·문장부호 무시) */
function bigrams(s: string): Set<string> {
  const t = loose(s);
  const out = new Set<string>();
  for (let i = 0; i < t.length - 1; i++) out.add(t.slice(i, i + 2));
  return out;
}

/**
 * 발췌가 빈 항목에 자료에서 그 항목과 가장 많이 겹치는 문장을 찾아 붙인다.
 * 모델이 발췌 칸을 가끔(실측 약 20%) 비워 평가 전체가 판단 보류되는 것을 막는다.
 * 실측(eval-v6): 칭찬은 자료 안 내용이면 0.29 이상, 자료 밖이면 0.04 이하.
 * 오개념 지적은 바른 설명(correct)으로 찾으며, 모델이 직접 고른 발췌와 30건 중 28건 같았다(나머지는 두 문장 모두 근거).
 */
export const EXCERPT_MATCH_MIN = { strength: 0.25, flag: 0.4 } as const;
export function matchExcerpt(material: string, hint: string, min: number): string | null {
  const h = bigrams(hint);
  let best: { sentence: string; score: number } | null = null;
  for (const sentence of material.split(/(?<=[.!?])\s+/)) {
    const g = bigrams(sentence);
    if (g.size < 4) continue;
    let hit = 0;
    for (const x of g) if (h.has(x)) hit++;
    const score = hit / g.size;
    if (!best || score > best.score) best = { sentence, score };
  }
  return best && best.score >= min ? best.sentence : null;
}

/** 자료 없는 모드에서 있지도 않은 자료를 가리키는 말 */
const MATERIAL_MENTION = /(학습\s*)?자료(와|를|에서|에는|에|의|가|는|도|로)|교재/;
/** 빠진 것이 있는데 다 맞았다고 말하는 표현 */
const OVERPRAISE = /모두|완벽|빠짐없|충분히|핵심을 (정확|잘)|전부/;

/** 자료 없는 모드에서는 자료를 언급한 문장만 걷어 낸다(입력에 그 말이 있으면 그대로 둔다). */
function withoutMaterialTalk(text: string, req: EvalRequest): string {
  if (req.basis === "material" || /자료|교재/.test(`${req.title} ${req.question} ${req.answerText}`)) return text;
  return squash(
    text
      .split(/(?<=[.!?])\s+/)
      .filter((sentence) => !MATERIAL_MENTION.test(sentence))
      .join(" "),
  );
}

export const WITHHELD_NO_EVIDENCE = "등록한 자료에서 근거를 확인할 수 있는 항목이 없어 판단을 보류해요. 자료나 답안을 보충해 다시 시도해 보세요.";
export const WITHHELD_BAD_FORMAT = "평가 결과의 형식이 올바르지 않아 판단을 보류해요. 잠시 뒤 다시 시도해 주세요.";

const MAX_READING_LINES = 12;

/** AI 가 그림에서 읽은 내용. 그림을 보낸 요청에만 붙인다. */
function readDrawing(raw: unknown): DrawingReading {
  const r = (typeof raw === "object" && raw !== null ? raw : {}) as Record<string, unknown>;
  const lines = (v: unknown) =>
    (Array.isArray(v) ? v : [])
      .filter((x): x is string => typeof x === "string")
      .map((x) => squash(x).slice(0, 200))
      .filter((x) => x && isSafe(x))
      .slice(0, MAX_READING_LINES);
  return { elements: lines(r.elements), unclear: lines(r.unclear) };
}

export const WITHHELD_UNREADABLE = "그림에서 알아볼 수 있는 내용이 없어 판단을 보류해요. 글씨와 화살표를 조금 더 또렷하게 그리거나 글로 설명을 남겨 주세요.";

export function validateEvaluation(raw: unknown, req: EvalRequest): EvalResult {
  if (!req.drawing || typeof raw !== "object" || raw === null) return validateItems(raw, req, null);
  const read = readDrawing((raw as Record<string, unknown>).drawingReading);
  const reading = {
    elements: read.elements.filter((l) => !hasForeignText(l, req)),
    unclear: read.unclear.filter((l) => !hasForeignText(l, req)),
  };
  // 그림이 답의 전부인데 읽은 것이 없으면, 모델이 항목을 냈더라도 추측으로 보고 보류한다.
  if (reading.elements.length === 0 && req.answerText.length < EVAL_MIN_ANSWER_CHARS) {
    return { status: "withheld", reason: WITHHELD_UNREADABLE, drawingReading: reading };
  }
  return { ...validateItems(raw, req, reading), drawingReading: reading };
}

function validateItems(raw: unknown, req: EvalRequest, reading: DrawingReading | null): EvalResult {
  if (typeof raw !== "object" || raw === null) return { status: "withheld", reason: WITHHELD_BAD_FORMAT };
  const r = raw as Record<string, unknown>;

  if (r.status === "withheld") {
    const said = typeof r.reason === "string" ? squash(r.reason).slice(0, MAX_TEXT_CHARS) : "";
    // 보류 사유는 사용자에게 그대로 보인다. 태그·필드 이름 같은 내부 용어나 링크가 섞였으면 일반 문구로 바꾼다.
    const reason = said && isSafe(said) && !hasForeignText(said, req) && !INTERNAL_TERMS.test(said) ? said : req.basis === "material" ? WITHHELD_NO_EVIDENCE : WITHHELD_BAD_FORMAT;
    return { status: "withheld", reason };
  }
  if (r.status !== "ok" || !Array.isArray(r.items)) return { status: "withheld", reason: WITHHELD_BAD_FORMAT };

  const material = squash(req.materialText);
  const clean = (v: unknown, max = MAX_TEXT_CHARS) => {
    const t = typeof v === "string" ? withoutMaterialTalk(squash(v), req).slice(0, max) : "";
    return t && isSafe(t) && !hasForeignText(t, req) ? t : "";
  };
  // 학습자가 이미 말한 것(확장 개념 중복 확인용)
  const said = loose([req.answerText, req.drawing?.structure, ...(reading?.elements ?? [])].join(" "));
  const items: EvalItem[] = [];
  const seen = new Set<string>();
  for (const x of r.items.slice(0, MAX_ITEMS * 2)) {
    if (typeof x !== "object" || x === null) continue;
    const d = x as Record<string, unknown>;
    let kind = KINDS.find((k) => k === d.kind);
    const text = clean(d.text);
    if (!kind || !text) continue;
    if ((req.drawing && d.fromUnclear === true) || !grounded(kind, d.target, req, reading)) continue;
    if (req.basis === "general" && TEXTBOOK_ASSERTION.test(text)) continue; // 읽은 책의 내용을 안다고 단정하지 않는다.
    const concept = clean(d.concept, 60);
    const why = clean(d.why);
    const correct = clean(d.correct);
    // 이유와 올바른 설명을 말하지 못하는 지적은 단정하지 않는다.
    if (kind === "check" && (!why || !correct)) kind = "unsure";

    const excerptRaw = typeof d.evidenceExcerpt === "string" ? squash(d.evidenceExcerpt) : "";
    let excerpt = req.basis === "material" && excerptRaw && material.includes(excerptRaw) ? excerptRaw : null;
    // 발췌가 비면 자료에서 근거 문장을 찾는다. 칭찬과 오개념 지적만 대상이며, 오개념은 바른 설명과 겹치는 문장만 더 엄격하게 인정한다.
    // 보완(gap)은 구제하지 않는다: 구제하면 질문 범위 밖의 까다로운 보완 요청이 늘었다(실측 v2 자료 정답 6/6 → 3/6).
    if (req.basis === "material" && !excerpt) {
      if (kind === "strength") excerpt = matchExcerpt(material, `${concept} ${text}`, EXCERPT_MATCH_MIN.strength);
      else if (kind === "check" && correct) excerpt = matchExcerpt(material, `${concept} ${correct}`, EXCERPT_MATCH_MIN.flag);
    }
    // 자료 기반의 평가 항목은 근거 없이 만들지 않는다. 확장·불확실 항목은 근거가 없을 수 있다.
    if (req.basis === "material" && !excerpt && kind !== "extend" && kind !== "unsure") continue;

    if (kind === "extend") {
      const name = loose(concept);
      if (name.length < 2 || said.includes(name)) continue; // 이미 설명한 개념
      if (items.filter((i) => i.kind === "extend").length >= MAX_EXTENDS) continue;
    }
    const key = loose(concept || text);
    // 같은 개념을 확장 개념과 지적으로 두 번 내지 않는다.
    if (kind === "extend" && seen.has(key)) continue;
    seen.add(key);

    const quote = typeof d.target === "string" ? squash(d.target).slice(0, 120) : "";
    items.push({
      kind,
      text,
      evidenceExcerpt: excerpt,
      needsTextbookCheck: req.basis === "general" && (kind === "check" || kind === "gap" || kind === "unsure"),
      ...(concept ? { concept } : {}),
      ...(kind === "check" && quote ? { said: quote } : {}),
      ...(kind !== "strength" && why ? { why } : {}),
      ...(kind !== "strength" && correct ? { correct } : {}),
      ...(kind === "extend" && req.basis === "material" && !excerpt ? { outsideMaterial: true } : {}),
    });
    if (items.length >= MAX_ITEMS) break;
  }

  // 지적과 겹치는 확장 개념은 뺀다(순서와 무관하게).
  const flagged = new Set(items.filter((i) => i.kind !== "extend" && i.kind !== "strength").map((i) => loose(i.concept || i.text)));
  const kept = items.filter((i) => i.kind !== "extend" || !flagged.has(loose(i.concept ?? "")));

  if (!kept.some((i) => i.kind !== "extend")) {
    return { status: "withheld", reason: req.basis === "material" ? WITHHELD_NO_EVIDENCE : WITHHELD_BAD_FORMAT };
  }

  const raws = (typeof r.summary === "object" && r.summary !== null ? r.summary : {}) as Record<string, unknown>;
  const flaws = kept.filter((i) => i.kind === "check" || i.kind === "gap");
  const names = (list: EvalItem[]) => list.map((i) => i.concept).filter(Boolean).join(", ");
  let covered = clean(raws.covered);
  if (flaws.length > 0 && OVERPRAISE.test(covered)) covered = "";
  if (!covered) {
    const good = names(kept.filter((i) => i.kind === "strength"));
    covered = good ? `${good} 부분은 맞게 설명했어요.` : "";
  }
  // 보완 범위는 실제로 남은 지적이 있을 때만 말한다.
  const missing = flaws.length === 0 ? "" : clean(raws.missing) || `${names(flaws) || "아래 항목"} 부분을 바로잡거나 보완해 보세요.`;

  const nextQuestions = Array.isArray(r.nextQuestions)
    ? r.nextQuestions
        .filter((q): q is string => typeof q === "string" && q.trim() !== "")
        .map((q) => squash(q).slice(0, MAX_TEXT_CHARS))
        .filter((q) => isSafe(q) && !hasForeignText(q, req) && (req.basis === "material" || !TEXTBOOK_ASSERTION.test(q)))
        .slice(0, MAX_NEXT_QUESTIONS)
    : [];

  return { status: "ok", items: kept, summary: { covered, missing }, nextQuestions };
}
