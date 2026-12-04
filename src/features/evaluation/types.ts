/**
 * AI 평가의 공용 타입(서버·화면 공유). 기획서 5.3 / 5.4.
 *
 * - 숫자 점수는 만들지 않는다.
 * - 모든 평가는 근거 유형(자료 기반 / AI 일반 지식 기반)과 모델·프롬프트 버전을 가진다.
 * - AI 제안(보완·확인)은 확정된 오개념이 아니라 검토 대기 항목이다.
 */

export type EvalBasis = "material" | "general";

/**
 * strength: 잘 이해한 부분 / check: 잘못 이해한 부분 / gap: 보완할 부분(필수 개념 누락)
 * extend: 함께 보면 좋은 개념(필수 아님) / unsure: 확인이 필요한 부분(근거·해석 불확실)
 * 판독하지 못한 부분은 항목이 아니라 DrawingReading.unclear(평가 제외)에 둔다.
 */
export type EvalItemKind = "strength" | "check" | "gap" | "extend" | "unsure";

export type EvalItem = {
  kind: EvalItemKind;
  text: string;
  /** 자료 기반: 항목마다 연결한 원문 발췌. 자료가 없으면 항상 null. */
  evidenceExcerpt: string | null;
  /** 자료 없는 모드: 직접 확인해 볼 필요가 있는지 */
  needsTextbookCheck: boolean;
  /** 개념 이름 */
  concept?: string;
  /** check: 학습자의 어떤 표현이, 왜 틀렸고, 올바른 설명은 무엇인지 */
  said?: string;
  why?: string;
  correct?: string;
  /** 자료 기반 평가에서 자료에 없는 개념(AI 일반 지식)을 제안한 경우 */
  outsideMaterial?: boolean;
};

/** 종합 피드백: 정확히 설명한 범위와 보완할 범위를 나눠 말한다. */
export type EvalSummary = { covered: string; missing: string };

export type EvalRequest = {
  basis: EvalBasis;
  title: string;
  question: string;
  /** 서식을 뺀 순수 글자. 그림만 설명한 경우에는 비어 있을 수 있다. */
  answerText: string;
  /** 자료 기반일 때만 의미가 있다. */
  materialText: string;
  /** 그림판에 그린 것이 있을 때만 */
  drawing?: EvalDrawing;
};

export type EvalDrawing = {
  /** 장면 전체를 렌더링한 PNG(base64, data URL 접두어 없음) */
  png: string;
  /** 장면 JSON 에서 뽑은 도형·글·연결 설명 */
  structure: string;
  /** AI 가 잘못 읽었을 때 사용자가 고쳐 준 설명 */
  correction: string;
};

/** AI 가 그림에서 읽은 내용. 평가보다 먼저 보여 주고 사용자가 고칠 수 있다(기획서 5.3). */
export type DrawingReading = { elements: string[]; unclear: string[] };

export type EvalResult =
  | { status: "ok"; items: EvalItem[]; nextQuestions: string[]; summary?: EvalSummary; drawingReading?: DrawingReading }
  /** 근거가 부족하거나 답안이 너무 짧을 때 판단을 보류한다. */
  | { status: "withheld"; reason: string; drawingReading?: DrawingReading };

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
export const EVAL_DRAWING_STRUCTURE_MAX_CHARS = 4000;
export const EVAL_DRAWING_CORRECTION_MAX_CHARS = 500;
/** base64 글자 수 한도(약 3MB 이미지) */
export const EVAL_DRAWING_PNG_MAX_CHARS = 4_000_000;

export const isMockModel = (modelId: string) => modelId.startsWith("mock-");
