/**
 * AI 평가의 공용 타입(서버·화면 공유). 기획서 5.3 / 5.4.
 *
 * - 숫자 점수는 만들지 않는다.
 * - 모든 평가는 근거 유형(자료 기반 / AI 일반 지식 기반)과 모델·프롬프트 버전을 가진다.
 * - AI 제안(보완·확인)은 확정된 오개념이 아니라 검토 대기 항목이다.
 */

export type EvalBasis = "material" | "general";

/** strength: 잘 설명한 부분 / gap: 보완할 부분 / check: 확인이 필요한 부분 */
export type EvalItemKind = "strength" | "gap" | "check";

export type EvalItem = {
  kind: EvalItemKind;
  text: string;
  /** 자료 기반: 항목마다 연결한 원문 발췌. 자료가 없으면 항상 null. */
  evidenceExcerpt: string | null;
  /** 자료 없는 모드: 교재와 대조해 볼 필요가 있는지 */
  needsTextbookCheck: boolean;
};

export type EvalRequest = {
  basis: EvalBasis;
  title: string;
  question: string;
  /** 서식을 뺀 순수 글자. 그림은 이번 범위에 포함하지 않는다. */
  answerText: string;
  /** 자료 기반일 때만 의미가 있다. */
  materialText: string;
};

export type EvalResult =
  | { status: "ok"; items: EvalItem[]; nextQuestions: string[] }
  /** 근거가 부족하거나 답안이 너무 짧을 때 판단을 보류한다. */
  | { status: "withheld"; reason: string };

export type EvalResponse = {
  basis: EvalBasis;
  /** 평가에 쓴 모델. 연습용 모의 평가는 `mock-` 로 시작한다. */
  modelId: string;
  promptVersion: string;
  result: EvalResult;
};

/** 요청 한도 */
export const EVAL_ANSWER_MAX_CHARS = 3000;
export const EVAL_MATERIAL_MAX_CHARS = 20000;
export const EVAL_MIN_ANSWER_CHARS = 20;

export const isMockModel = (modelId: string) => modelId.startsWith("mock-");
