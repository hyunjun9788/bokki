import { QUESTION_MIN_MATERIAL_CHARS, type QuestionRequest, type QuestionResponse } from "../../features/questions/api-types.ts";
import type { EvalConfig } from "./config.ts";
import { EvaluatorError } from "./evaluator.ts";
import { LIMIT_MESSAGES, type Limiter } from "./limiter.ts";
import { estimateCostKrw, isKnownModel, roughTokens } from "./pricing.ts";
import type { QuestionGenerator } from "./question-generator.ts";
import { recordUsage, type UsageEvent } from "./usage-log.ts";
import { INSUFFICIENT_MATERIAL, validateQuestions } from "./validate-questions.ts";

/**
 * 질문 제안 한 건의 전체 흐름: 호출 제한 확인 → 생성기 호출 → 결과 형식·근거 검사 → 비용·시간 기록.
 * 평가 서비스와 같은 한도(세션·IP·일일 비용)를 함께 쓴다. 원문은 어디에도 기록하지 않는다.
 */

export type QuestionServiceDeps = {
  config: EvalConfig;
  generator: QuestionGenerator;
  limiter: Limiter;
  log?: (event: UsageEvent) => void | Promise<void>;
  now?: () => number;
};

export type QuestionServiceResult =
  | { status: 200; body: QuestionResponse }
  | { status: 429 | 502 | 503 | 504; body: { error: string }; retryAfterSec?: number };

function worstCaseKrw(req: QuestionRequest, config: EvalConfig, g: QuestionGenerator): number {
  if (g.provider === "mock") return 0;
  const chars = req.materialText.length + req.title.length + req.purpose.length + req.scope.length + 2000;
  return estimateCostKrw(g.modelId, { inputTokens: roughTokens(chars), outputTokens: config.questionMaxOutputTokens }, config.usdKrw) * config.maxAttempts;
}

export async function runQuestionSuggestion(
  req: QuestionRequest,
  ctx: { sessionId: string; ip: string },
  deps: QuestionServiceDeps,
): Promise<QuestionServiceResult> {
  const { config, generator, limiter } = deps;
  const now = deps.now ?? Date.now;
  const log = deps.log ?? ((e: UsageEvent) => recordUsage(e, config.usageLogFile));
  const event = (e: Partial<UsageEvent> & Pick<UsageEvent, "outcome">): UsageEvent => ({
    at: new Date(now()).toISOString(),
    task: "questions",
    inputTokens: 0,
    outputTokens: 0,
    costKrw: 0,
    costKnown: true,
    latencyMs: 0,
    attempts: 0,
    basis: req.basis,
    provider: generator.provider,
    model: generator.modelId,
    promptVersion: generator.promptVersion,
    answerChars: 0,
    materialChars: req.materialText.length,
    ...e,
  });
  const respond = (result: QuestionResponse["result"]): QuestionServiceResult => ({
    status: 200,
    body: { basis: req.basis, modelId: generator.modelId, promptVersion: generator.promptVersion, result },
  });

  // 자료가 너무 짧으면 모델을 부르지 않고(비용 0) 자료 보충을 안내한다.
  if (req.basis === "material" && req.materialText.trim().length < QUESTION_MIN_MATERIAL_CHARS) {
    await log(event({ outcome: "withheld", code: "material_too_short" }));
    return respond({ status: "insufficient", reason: INSUFFICIENT_MATERIAL });
  }

  const decision = limiter.acquire(ctx.sessionId, ctx.ip, worstCaseKrw(req, config, generator));
  if (!decision.ok) {
    await log(event({ outcome: "limited", code: decision.reason }));
    return { status: 429, body: { error: LIMIT_MESSAGES[decision.reason] }, retryAfterSec: decision.retryAfterSec };
  }

  const started = now();
  try {
    const out = await generator.generate(req);
    const latencyMs = now() - started;
    const costKrw = estimateCostKrw(generator.modelId, out.usage, config.usdKrw);
    limiter.record(costKrw);
    const result = validateQuestions(out.raw, req);
    await log(
      event({
        outcome: result.status === "ok" ? "success" : "withheld",
        inputTokens: out.usage.inputTokens,
        outputTokens: out.usage.outputTokens,
        costKrw,
        costKnown: generator.provider === "mock" || isKnownModel(generator.modelId),
        latencyMs,
        attempts: out.attempts,
        code: out.stopReason === "refusal" ? "refusal" : undefined,
      }),
    );
    return respond(result);
  } catch (e) {
    const latencyMs = now() - started;
    const err = e instanceof EvaluatorError ? e : new EvaluatorError("network", "unexpected", 0);
    const costKrw = estimateCostKrw(generator.modelId, err.usage, config.usdKrw);
    limiter.record(costKrw);
    await log(
      event({
        outcome: "error",
        code: err.code,
        inputTokens: err.usage.inputTokens,
        outputTokens: err.usage.outputTokens,
        costKrw,
        costKnown: isKnownModel(generator.modelId),
        latencyMs,
        attempts: err.attempts,
      }),
    );
    const status = err.code === "timeout" ? 504 : err.code === "rate_limited" || err.code === "overloaded" ? 503 : 502;
    return { status, body: { error: err.userMessage }, retryAfterSec: err.retryAfterSec ?? undefined };
  } finally {
    decision.release();
  }
}
