import type { EvalRequest } from "../../features/evaluation/types.ts";
import { createStructuredCaller } from "./anthropic-call.ts";
import type { EvalConfig } from "./config.ts";
import type { Evaluator, EvaluatorOutput } from "./evaluator.ts";
import { buildPrompt, OUTPUT_SCHEMA, PROMPT_VERSION } from "./prompt.ts";
import { hasForeignText, validateEvaluation, WITHHELD_NO_EVIDENCE } from "./validate-evaluation.ts";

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
      const ask = () => call({ system, user, imagePng: req.drawing?.png, schema: OUTPUT_SCHEMA as unknown as Record<string, unknown>, maxOutputTokens: config.maxOutputTokens, effort: config.effort });
      let out = await ask();
      // 의도하지 않은 외국어가 섞이면 한 번만 다시 받는다. 그래도 남으면 서버 검사가 그 문장을 버린다.
      // 자료 기반인데 근거 발췌를 빠뜨려 전부 버려지는 경우도 한 번만 다시 받는다.
      const lostEvidence = () => {
        const r = validateEvaluation(out.raw, req);
        return req.basis === "material" && (out.raw as { status?: unknown }).status === "ok" && r.status === "withheld" && r.reason === WITHHELD_NO_EVIDENCE;
      };
      if (out.raw && (hasForeignText(JSON.stringify(out.raw), req) || lostEvidence())) {
        try {
          const again = await ask();
          out = {
            ...again,
            usage: { inputTokens: out.usage.inputTokens + again.usage.inputTokens, outputTokens: out.usage.outputTokens + again.usage.outputTokens },
            attempts: out.attempts + again.attempts,
          };
        } catch {
          // 다시 받기에 실패하면 처음 결과를 쓴다.
        }
      }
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
