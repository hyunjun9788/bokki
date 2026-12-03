import type { EvalItem, EvalItemKind, EvalRequest, EvalResult } from "../../features/evaluation/types.ts";

/**
 * 평가 결과 검사. 어떤 평가기(모의·실제 모델)가 만든 결과든 저장·표시 전에 반드시 통과시킨다.
 * (기획서 8장: 결과 형식·근거 검사)
 *
 *  - 자료 기반: 모든 항목에 원문 발췌가 있어야 하고, 그 발췌는 실제로 등록한 자료 안에 있어야 한다.
 *    근거를 확인할 수 없는 항목은 버리고, 하나도 남지 않으면 판단을 보류한다.
 *  - 자료 없음: 발췌를 붙이지 않고, 보완·확인 항목은 교재 확인 필요로 표시한다.
 *    사용자가 읽은 책에서 빠졌다고 단정하는 표현은 버린다.
 */

const KINDS: readonly EvalItemKind[] = ["strength", "gap", "check"];
const MAX_ITEMS = 9;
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

export const WITHHELD_NO_EVIDENCE = "등록한 자료에서 근거를 확인할 수 있는 항목이 없어 판단을 보류해요. 자료나 답안을 보충해 다시 시도해 보세요.";
export const WITHHELD_BAD_FORMAT = "평가 결과의 형식이 올바르지 않아 판단을 보류해요. 잠시 뒤 다시 시도해 주세요.";

export function validateEvaluation(raw: unknown, req: EvalRequest): EvalResult {
  if (typeof raw !== "object" || raw === null) return { status: "withheld", reason: WITHHELD_BAD_FORMAT };
  const r = raw as Record<string, unknown>;

  if (r.status === "withheld") {
    const said = typeof r.reason === "string" ? squash(r.reason).slice(0, MAX_TEXT_CHARS) : "";
    // 보류 사유는 사용자에게 그대로 보인다. 태그·필드 이름 같은 내부 용어나 링크가 섞였으면 일반 문구로 바꾼다.
    const reason = said && isSafe(said) && !INTERNAL_TERMS.test(said) ? said : req.basis === "material" ? WITHHELD_NO_EVIDENCE : WITHHELD_BAD_FORMAT;
    return { status: "withheld", reason };
  }
  if (r.status !== "ok" || !Array.isArray(r.items)) return { status: "withheld", reason: WITHHELD_BAD_FORMAT };

  const material = squash(req.materialText);
  const items: EvalItem[] = [];
  for (const x of r.items.slice(0, MAX_ITEMS * 2)) {
    if (typeof x !== "object" || x === null) continue;
    const d = x as Record<string, unknown>;
    const kind = KINDS.find((k) => k === d.kind);
    const text = typeof d.text === "string" ? squash(d.text).slice(0, MAX_TEXT_CHARS) : "";
    if (!kind || !text || !isSafe(text)) continue;

    if (req.basis === "material") {
      const excerpt = typeof d.evidenceExcerpt === "string" ? squash(d.evidenceExcerpt) : "";
      if (!excerpt || !material.includes(excerpt)) continue; // 근거 없는 항목은 만들지 않는다.
      items.push({ kind, text, evidenceExcerpt: excerpt, needsTextbookCheck: false });
    } else {
      if (TEXTBOOK_ASSERTION.test(text)) continue; // 읽은 책의 내용을 안다고 단정하지 않는다.
      items.push({ kind, text, evidenceExcerpt: null, needsTextbookCheck: kind !== "strength" });
    }
    if (items.length >= MAX_ITEMS) break;
  }

  if (items.length === 0) {
    return { status: "withheld", reason: req.basis === "material" ? WITHHELD_NO_EVIDENCE : WITHHELD_BAD_FORMAT };
  }

  const nextQuestions = Array.isArray(r.nextQuestions)
    ? r.nextQuestions
        .filter((q): q is string => typeof q === "string" && q.trim() !== "")
        .map((q) => squash(q).slice(0, MAX_TEXT_CHARS))
        .filter((q) => isSafe(q) && (req.basis === "material" || !TEXTBOOK_ASSERTION.test(q)))
        .slice(0, MAX_NEXT_QUESTIONS)
    : [];

  return { status: "ok", items, nextQuestions };
}
