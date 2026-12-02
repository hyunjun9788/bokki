import type { questionSource } from "@/server/db/schema";
import type { TopicDraft } from "@/features/topics/topic-draft";

/**
 * 질문 제안 — AI 연동 전 임시 구현.
 *
 * 화면은 `QuestionSuggester` 인터페이스만 알고 있다. 나중에 모델 호출(서버)로 바꿔도 화면은 그대로 쓴다.
 * 기획서 4장 규칙:
 *  - 자료 기반: 모든 질문에 근거 발췌를 연결한다. 근거를 만들 수 없으면 질문을 만들지 않고 자료 보충을 요청한다.
 *  - 자료 없음: 주제·범위를 기준으로 2~3개의 개방형 질문. 'AI 일반 지식 기반'으로 표시하고,
 *    사용자가 읽은 책의 범위나 표현을 안다고 가정하지 않는다.
 */
export type QuestionSource = (typeof questionSource.enumValues)[number];

export type SuggestedQuestion = {
  id: string;
  text: string;
  source: QuestionSource;
  /** 자료 기반 질문의 근거 발췌 */
  evidenceExcerpt: string | null;
};

export type SuggestResult =
  | { status: "ok"; questions: SuggestedQuestion[] }
  /** 자료가 짧거나 범위가 모호해 근거 있는 질문을 만들 수 없음 */
  | { status: "needs_more_material" };

export type QuestionSuggester = (draft: TopicDraft) => Promise<SuggestResult>;

const MAX_QUESTIONS = 3;
const MIN_EXCERPT_CHARS = 20;
const MIN_MATERIAL_CHARS = 40;
const MAX_EXCERPT_CHARS = 160;

/** 문장 단위로 나눈 뒤, 질문의 근거로 쓸 만큼 긴 문장만 남긴다. */
function pickExcerpts(material: string): string[] {
  const sentences = material
    .split(/(?<=[.!?。])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= MIN_EXCERPT_CHARS);
  if (sentences.length <= MAX_QUESTIONS) return sentences;
  // 자료 전체에서 고르게 뽑는다.
  const step = sentences.length / MAX_QUESTIONS;
  return Array.from({ length: MAX_QUESTIONS }, (_, i) => sentences[Math.floor(i * step)]);
}

function clip(text: string): string {
  return text.length > MAX_EXCERPT_CHARS ? `${text.slice(0, MAX_EXCERPT_CHARS)}…` : text;
}

export const suggestQuestions: QuestionSuggester = async (draft) => {
  const title = draft.title;

  if (draft.mode === "material") {
    const material = draft.materialText.trim();
    const excerpts = material.length >= MIN_MATERIAL_CHARS ? pickExcerpts(material) : [];
    if (excerpts.length === 0) return { status: "needs_more_material" };
    return {
      status: "ok",
      questions: excerpts.map((excerpt, i) => ({
        id: `s${i + 1}`,
        text: `「${title}」 자료의 ${i + 1}번째 대목을 내 말로 설명해 보세요.`,
        source: "ai_material" as const,
        evidenceExcerpt: clip(excerpt),
      })),
    };
  }

  const scope = draft.scope.trim();
  const within = scope ? ` (범위: ${scope})` : "";
  return {
    status: "ok",
    questions: [
      `「${title}」의 핵심 개념을 글이나 그림으로 설명해 보세요.${within}`,
      `「${title}」의 주요 단계나 과정을 순서대로 설명해 보세요.${within}`,
      `「${title}」에서 개념들이 서로 어떻게 연결되는지 설명해 보세요.${within}`,
    ].map((text, i) => ({
      id: `s${i + 1}`,
      text,
      source: "ai_general" as const,
      evidenceExcerpt: null,
    })),
  };
};
