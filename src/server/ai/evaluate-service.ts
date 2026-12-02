import { EVAL_MIN_ANSWER_CHARS, type EvalRequest, type EvalResponse } from "../../features/evaluation/types.ts";
import type { EvalConfig } from "./config.ts";
import { EvaluatorError, type Evaluator } from "./evaluator.ts";
import { LIMIT_MESSAGES, type Limiter } from "./limiter.ts";
import { estimateCostKrw, isKnownModel, roughTokens } from "./pricing.ts";
import { recordUsage, type UsageEvent } from "./usage-log.ts";
import { validateEvaluation } from "./validate-evaluation.ts";

/**
 * 평가 한 건의 전체 흐름: 호출 제한 확인 → 평가기 호출 → 결과 형식·근거 검사 → 비용·시간 기록.
 * 라우트와 테스트가 같은 함수를 쓴다. 원문은 어디에도 기록하지 않는다.
 */

export type ServiceDeps = {
  config: EvalConfig;
  evaluator: Evaluator;
  limiter: Limiter;
  log?: (event: UsageEvent) => void | Promise<void>;
  now?: () => number;
};

export type ServiceResult = { status: 200; body: EvalResponse } | { status: 429 | 502 | 503 | 504; body: { error: string }; retryAfterSec?: number };

/** 호출 전 예산 확인용 최악 비용 어림(입력은 글자 수로 어림, 출력은 최대 토큰). */
function worstCaseKrw(req: EvalRequest, config: EvalConfig, evaluator: Evaluator): number {
  if (evaluator.provider === "mock") return 0;
  const chars = req.answerText.length + req.materialText.length + req.question.length + req.title.length + 2500;
  return estimateCostKrw(evaluator.modelId, { inputTokens: roughTokens(chars), outputTokens: config.maxOutputTokens }, config.usdKrw) * config.maxAttempts;
}

export async function runEvaluation(req: EvalRequest, ctx: { sessionId: string; ip: string }, deps: ServiceDeps): Promise<ServiceResult> {
  const { config, evaluator, limiter } = deps;
  const now = deps.now ?? Date.now;
  const log = deps.log ?? ((e: UsageEvent) => recordUsage(e, config.usageLogFile));
  const base = {
    basis: req.basis,
    provider: evaluator.provider,
    model: evaluator.modelId,
    promptVersion: evaluator.promptVersion,
    answerChars: req.answerText.length,
    materialChars: req.materialText.length,
  };
  const event = (e: Partial<UsageEvent> & Pick<UsageEvent, "outcome">): UsageEvent => ({
    at: new Date(now()).toISOString(),
    task: "evaluate" as const,
    inputTokens: 0,
    outputTokens: 0,
    costKrw: 0,
    costKnown: true,
    latencyMs: 0,
    attempts: 0,
    ...base,
    ...e,
  });

  // 너무 짧은 답안은 모델을 부르지 않고(비용 0) 바로 판단을 보류한다.
  if (req.answerText.length < EVAL_MIN_ANSWER_CHARS) {
    const reason = `답안이 너무 짧아(${EVAL_MIN_ANSWER_CHARS}자 미만) 판단을 보류해요. 기억나는 내용을 조금 더 써서 다시 시도해 보세요.`;
    await log(event({ outcome: "withheld", code: "too_short" }));
    return { status: 200, body: { basis: req.basis, modelId: evaluator.modelId, promptVersion: evaluator.promptVersion, result: { status: "withheld", reason } } };
  }

  const decision = limiter.acquire(ctx.sessionId, ctx.ip, worstCaseKrw(req, config, evaluator));
  if (!decision.ok) {
    await log(event({ outcome: "limited", code: decision.reason }));
    return { status: 429, body: { error: LIMIT_MESSAGES[decision.reason] }, retryAfterSec: decision.retryAfterSec };
  }

  const started = now();
  try {
    const out = await evaluator.evaluate(req);
    const latencyMs = now() - started;
    const costKrw = estimateCostKrw(evaluator.modelId, out.usage, config.usdKrw);
    const costKnown = evaluator.provider === "mock" || isKnownModel(evaluator.modelId);
    limiter.record(costKrw);
    const result = validateEvaluation(out.raw, req);
    await log(
      event({
        outcome: result.status === "ok" ? "success" : "withheld",
        inputTokens: out.usage.inputTokens,
        outputTokens: out.usage.outputTokens,
        costKrw,
        costKnown,
        latencyMs,
        attempts: out.attempts,
        code: out.stopReason === "refusal" ? "refusal" : undefined,
      }),
    );
    return { status: 200, body: { basis: req.basis, modelId: evaluator.modelId, promptVersion: evaluator.promptVersion, result } };
  } catch (e) {
    const latencyMs = now() - started;
    const err = e instanceof EvaluatorError ? e : new EvaluatorError("network", "unexpected", 0);
    // 실패해도 이미 쓴 토큰은 비용으로 센다(응답은 왔지만 쓸 수 없었던 경우 등).
    const costKrw = estimateCostKrw(evaluator.modelId, err.usage, config.usdKrw);
    limiter.record(costKrw);
    await log(
      event({ outcome: "error", code: err.code, inputTokens: err.usage.inputTokens, outputTokens: err.usage.outputTokens, costKrw, costKnown: isKnownModel(evaluator.modelId), latencyMs, attempts: err.attempts }),
    );
    const status = err.code === "timeout" ? 504 : err.code === "rate_limited" || err.code === "overloaded" ? 503 : 502;
    return { status, body: { error: err.userMessage }, retryAfterSec: err.retryAfterSec ?? undefined };
  } finally {
    decision.release();
  }
}
