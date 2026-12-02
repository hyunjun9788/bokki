import type { questionSource } from "@/server/db/schema";
import type { TopicDraft } from "@/features/topics/topic-draft";
import type { QuestionRequest, QuestionResponse } from "@/features/questions/api-types";

/**
 * 질문 제안 — 서버 API(/api/questions) 호출.
 *
 * 화면은 `QuestionSuggester` 인터페이스만 알고 있다. 기획서 4장 규칙은 서버가 지킨다:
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
  | { status: "ok"; questions: SuggestedQuestion[]; modelId: string }
  /** 자료가 짧거나 범위가 모호해 근거 있는 질문을 만들 수 없음 */
  | { status: "insufficient"; reason: string }
  /** 호출 제한·네트워크·서버 오류. 사용자에게 보여 줄 안내와 재시도 가능 여부 */
  | { status: "error"; message: string };

export type QuestionSuggester = (draft: TopicDraft, signal?: AbortSignal) => Promise<SuggestResult>;

const FALLBACK_ERROR = "질문을 불러오지 못했어요. 잠시 뒤 다시 시도하거나, 아래에서 직접 질문을 써 주세요.";

export const suggestQuestions: QuestionSuggester = async (draft, signal) => {
  const body: QuestionRequest = {
    basis: draft.mode,
    title: draft.title,
    purpose: draft.purpose,
    scope: draft.scope,
    materialText: draft.materialText,
  };
  try {
    const res = await fetch("/api/questions", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      signal,
    });
    const data: unknown = await res.json().catch(() => null);
    if (!res.ok) {
      const message = typeof (data as { error?: unknown } | null)?.error === "string" ? (data as { error: string }).error : FALLBACK_ERROR;
      return { status: "error", message };
    }
    const r = data as QuestionResponse;
    if (r.result.status === "insufficient") return { status: "insufficient", reason: r.result.reason };
    const source: QuestionSource = r.basis === "material" ? "ai_material" : "ai_general";
    return {
      status: "ok",
      modelId: r.modelId,
      questions: r.result.questions.map((q, i) => ({ id: `s${i + 1}`, text: q.text, source, evidenceExcerpt: q.evidenceExcerpt })),
    };
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") throw e;
    return { status: "error", message: FALLBACK_ERROR };
  }
};
