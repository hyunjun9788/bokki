import { QUESTION_MAX_COUNT, type ProposedQuestion, type QuestionRequest, type QuestionResult } from "../../features/questions/api-types.ts";
import { INTERNAL_TERMS, isSafe, squash, TEXTBOOK_ASSERTION } from "./validate-evaluation.ts";

/**
 * 질문 제안 결과 검사(기획서 8장: 결과 형식·근거 검사). 어떤 생성기가 만든 결과든 화면에 보내기 전에 통과시킨다.
 *  - 자료 기반: 모든 질문에 원문 발췌가 있어야 하고, 그 발췌는 실제 자료 안에 있어야 한다. 근거 없는 질문은 버린다.
 *  - 자료 없음: 발췌는 붙이지 않고, 특정 교재를 가정하는 표현이 든 질문은 버린다.
 *  - 공통: 링크·코드·태그·내부 용어가 든 질문, 너무 짧거나 긴 질문, 중복 질문은 버린다. 하나도 안 남으면 insufficient.
 */

const MAX_TEXT_CHARS = 300;
const MIN_TEXT_CHARS = 8;
const MIN_EXCERPT_CHARS = 8;

export const INSUFFICIENT_MATERIAL = "등록한 자료에서 근거를 확인할 수 있는 질문을 만들지 못했어요. 자료를 조금 더 붙여 넣어 주세요.";
export const INSUFFICIENT_GENERAL = "질문을 만들지 못했어요. 주제를 조금 더 구체적으로 적어 주세요.";

const clipExcerpt = (s: string) => (s.length > 160 ? `${s.slice(0, 160).trim()}…` : s);

export function validateQuestions(raw: unknown, req: QuestionRequest): QuestionResult {
  const fallback = req.basis === "material" ? INSUFFICIENT_MATERIAL : INSUFFICIENT_GENERAL;
  if (typeof raw !== "object" || raw === null) return { status: "insufficient", reason: fallback };
  const r = raw as Record<string, unknown>;

  if (r.status === "insufficient") {
    const said = typeof r.reason === "string" ? squash(r.reason).slice(0, MAX_TEXT_CHARS) : "";
    // 사용자에게 그대로 보인다: 내부 용어·링크가 섞였으면 일반 문구로 바꾼다.
    return { status: "insufficient", reason: said && isSafe(said) && !INTERNAL_TERMS.test(said) ? said : fallback };
  }
  if (r.status !== "ok" || !Array.isArray(r.questions)) return { status: "insufficient", reason: fallback };

  const material = squash(req.materialText);
  const seen = new Set<string>();
  const out: ProposedQuestion[] = [];
  for (const x of r.questions.slice(0, QUESTION_MAX_COUNT * 2)) {
    if (typeof x !== "object" || x === null) continue;
    const d = x as Record<string, unknown>;
    const text = typeof d.text === "string" ? squash(d.text) : "";
    if (text.length < MIN_TEXT_CHARS || text.length > MAX_TEXT_CHARS || !isSafe(text) || INTERNAL_TERMS.test(text)) continue;
    if (seen.has(text)) continue;

    if (req.basis === "material") {
      const excerpt = typeof d.evidenceExcerpt === "string" ? squash(d.evidenceExcerpt) : "";
      if (excerpt.length < MIN_EXCERPT_CHARS || !material.includes(excerpt)) continue; // 근거 없는 질문은 만들지 않는다.
      out.push({ text, evidenceExcerpt: clipExcerpt(excerpt) });
    } else {
      if (TEXTBOOK_ASSERTION.test(text) || /교재에 나온|책에서 배운|교재에서 배운/.test(text)) continue;
      out.push({ text, evidenceExcerpt: null });
    }
    seen.add(text);
    if (out.length >= QUESTION_MAX_COUNT) break;
  }
  if (out.length === 0) return { status: "insufficient", reason: fallback };
  return { status: "ok", questions: out };
}
