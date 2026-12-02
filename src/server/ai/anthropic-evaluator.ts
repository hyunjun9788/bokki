import type { EvalRequest } from "../../features/evaluation/types.ts";
import { createStructuredCaller } from "./anthropic-call.ts";
import type { EvalConfig } from "./config.ts";
import type { Evaluator, EvaluatorOutput } from "./evaluator.ts";
import { buildPrompt, OUTPUT_SCHEMA, PROMPT_VERSION } from "./prompt.ts";

/**
 * Anthropic(Claude) 평가기. 호출·재시도·오류 분류는 anthropic-call.ts 의 공통부를 쓴다.
 * 이 파일은 평가 프롬프트를 만들고, 거절(refusal)을 판단 보류로 바꾸는 일만 한다.
 */
export function createAnthropicEvaluator(config: EvalConfig): Evaluator {
  const call = createStructuredCaller(config);

  return {
    provider: "anthropic",
    modelId: config.model,
    promptVersion: PROMPT_VERSION,

    async evaluate(req: EvalRequest): Promise<EvaluatorOutput> {
      const nonce = crypto.randomUUID().replace(/-/g, "").slice(0, 16);
      const { system, user } = buildPrompt(req, nonce);
      const out = await call({ system, user, schema: OUTPUT_SCHEMA as unknown as Record<string, unknown>, maxOutputTokens: config.maxOutputTokens, effort: config.effort });
      if (out.stopReason === "refusal") {
        return {
          ...out,
          raw: { status: "withheld", reason: "AI가 이 내용은 평가하지 않기로 했어요. 다른 표현으로 다시 써 보거나 자료를 확인해 주세요.", items: [], nextQuestions: [] },
        };
      }
      return out;
    },
  };
}
