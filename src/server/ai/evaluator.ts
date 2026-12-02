import type { EvalRequest } from "../../features/evaluation/types.ts";
import type { EvalConfig } from "./config.ts";
import type { Usage } from "./pricing.ts";

/**
 * 평가기 인터페이스. 라우트·비교 도구는 이 모양만 안다 — 특정 모델·제공자에 묶이지 않는다.
 * 새 제공자는 `Evaluator` 하나를 구현하고 `createEvaluator` 에 한 줄 추가하면 된다.
 */

export type EvaluatorOutput = {
  /** 모델이 돌려준 원본(아직 검사 전). 반드시 validateEvaluation 을 거쳐야 한다. */
  raw: unknown;
  /** 재시도까지 합친 토큰 사용량 */
  usage: Usage;
  attempts: number;
  stopReason: string | null;
};

export interface Evaluator {
  readonly provider: string;
  readonly modelId: string;
  readonly promptVersion: string;
  evaluate(req: EvalRequest): Promise<EvaluatorOutput>;
}

export type EvaluatorErrorCode =
  | "rate_limited" // 제공자의 요청 한도
  | "overloaded" // 제공자 과부하(529)
  | "timeout"
  | "network"
  | "upstream" // 그 밖의 5xx
  | "auth" // 키 없음/잘못됨/권한 없음 — 서버 설정 문제
  | "bad_request"
  | "truncated" // 최대 출력 토큰에서 잘림
  | "bad_output"; // JSON 이 아니거나 비어 있음

const USER_MESSAGES: Record<EvaluatorErrorCode, string> = {
  rate_limited: "지금 AI 확인 요청이 몰려 있어요. 잠시 뒤 다시 시도해 주세요.",
  overloaded: "AI 서버가 바빠요. 잠시 뒤 다시 시도해 주세요.",
  timeout: "AI 확인이 너무 오래 걸려 중단했어요. 쓴 내용은 그대로 있어요. 다시 시도해 주세요.",
  network: "AI 서버에 연결하지 못했어요. 쓴 내용은 그대로 있어요. 잠시 뒤 다시 시도해 주세요.",
  upstream: "AI 서버에 일시적인 문제가 있어요. 잠시 뒤 다시 시도해 주세요.",
  auth: "AI 확인 기능을 지금 사용할 수 없어요. 서비스 설정을 점검 중이니 잠시 뒤 다시 시도해 주세요.",
  bad_request: "이번 내용은 AI가 확인하지 못했어요. 글 길이를 줄여 다시 시도해 보세요.",
  truncated: "AI 답변이 너무 길어져 중단됐어요. 다시 시도해 주세요.",
  bad_output: "AI 답변을 읽지 못했어요. 다시 시도해 주세요.",
};

const RETRYABLE: ReadonlySet<EvaluatorErrorCode> = new Set(["rate_limited", "overloaded", "timeout", "network", "upstream", "bad_output"]);

export class EvaluatorError extends Error {
  readonly retryable: boolean;
  readonly userMessage: string;
  constructor(
    readonly code: EvaluatorErrorCode,
    /** 로그용 짧은 사유(원문·키 없음) */
    readonly detail: string,
    readonly attempts: number,
    /** 실패 전에 이미 쓴 토큰(응답은 왔지만 쓸 수 없었던 경우) */
    readonly usage: Usage = { inputTokens: 0, outputTokens: 0 },
    /** 제공자가 알려 준 대기 시간(초) */
    readonly retryAfterSec: number | null = null,
  ) {
    super(`${code}: ${detail}`);
    this.name = "EvaluatorError";
    this.retryable = RETRYABLE.has(code);
    this.userMessage = USER_MESSAGES[code];
  }
}

/** 설정에 맞는 평가기를 만든다. 제공자를 늘릴 때는 여기에만 추가한다. */
export async function createEvaluator(config: EvalConfig): Promise<Evaluator> {
  if (config.provider === "mock") {
    const { createMockEvaluator } = await import("./mock-evaluator.ts");
    return createMockEvaluator();
  }
  const { createAnthropicEvaluator } = await import("./anthropic-evaluator.ts");
  return createAnthropicEvaluator(config);
}
