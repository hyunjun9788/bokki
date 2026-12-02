/**
 * 질문 제안 API 의 공용 타입(서버·화면 공유). 기획서 4장.
 * 숫자 점수는 없다. 모든 응답은 근거 유형(basis)과 모델·프롬프트 버전을 가진다.
 */

export type QuestionBasis = "material" | "general";

export type QuestionRequest = {
  basis: QuestionBasis;
  title: string;
  /** 자료 없이 시작할 때만 쓴다 */
  purpose: string;
  scope: string;
  materialText: string;
};

export type ProposedQuestion = {
  text: string;
  /** 자료 기반 질문의 근거 발췌(자료 원문). 자료 없음이면 null */
  evidenceExcerpt: string | null;
};

export type QuestionResult =
  | { status: "ok"; questions: ProposedQuestion[] }
  /** 자료가 짧거나 범위가 모호해 근거 있는 질문을 만들 수 없음 */
  | { status: "insufficient"; reason: string };

export type QuestionResponse = {
  basis: QuestionBasis;
  modelId: string;
  promptVersion: string;
  result: QuestionResult;
};

export const QUESTION_MAX_COUNT = 3;
export const QUESTION_MIN_MATERIAL_CHARS = 40;
