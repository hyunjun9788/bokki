import { QUESTION_MAX_COUNT, type QuestionRequest } from "../../features/questions/api-types.ts";
import { createStructuredCaller } from "./anthropic-call.ts";
import type { EvalConfig } from "./config.ts";
import type { EvaluatorOutput } from "./evaluator.ts";
import { buildQuestionPrompt, QUESTION_OUTPUT_SCHEMA, QUESTION_PROMPT_VERSION } from "./prompt-questions.ts";

/**
 * 질문 생성기 인터페이스. 평가기와 같은 이유로 특정 모델·제공자에 묶이지 않는다(EVAL_PROVIDER / EVAL_MODEL 로 고른다).
 */
export interface QuestionGenerator {
  readonly provider: string;
  readonly modelId: string;
  readonly promptVersion: string;
  generate(req: QuestionRequest): Promise<EvaluatorOutput>;
}

export const MOCK_QUESTION_MODEL_ID = "mock-template-v0";

/** 문장 단위로 나눈 뒤, 질문의 근거로 쓸 만큼 긴 문장만 남기고 자료 전체에서 고르게 뽑는다. */
function pickExcerpts(material: string): string[] {
  const sentences = material
    .split(/(?<=[.!?。])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 20);
  if (sentences.length <= QUESTION_MAX_COUNT) return sentences;
  const step = sentences.length / QUESTION_MAX_COUNT;
  return Array.from({ length: QUESTION_MAX_COUNT }, (_, i) => sentences[Math.floor(i * step)]);
}

/** 연습용(키 없음) 생성기: 정해진 틀 질문. 실제 AI 가 아니다. */
export function createMockQuestionGenerator(): QuestionGenerator {
  return {
    provider: "mock",
    modelId: MOCK_QUESTION_MODEL_ID,
    promptVersion: "mock-0",
    async generate(req) {
      const usage = { inputTokens: 0, outputTokens: 0 };
      let raw: unknown;
      if (req.basis === "material") {
        const excerpts = req.materialText.trim().length >= 40 ? pickExcerpts(req.materialText.trim()) : [];
        raw = excerpts.length
          ? {
              status: "ok",
              reason: "",
              questions: excerpts.map((e, i) => ({ text: `「${req.title}」 자료의 ${i + 1}번째 대목을 내 말로 설명해 보세요.`, evidenceExcerpt: e })),
            }
          : { status: "insufficient", reason: "", questions: [] };
      } else {
        // 주제·범위는 화면의 '복습 주제' 카드에 보이므로 질문에는 반복하지 않는다.
        raw = {
          status: "ok",
          reason: "",
          questions: [
            "핵심 개념을 나만의 언어로 설명해 보세요.",
            "주요 과정이나 흐름을 순서대로 설명해 보세요.",
            "주요 개념들이 서로 어떻게 연결되는지 설명해 보세요.",
          ].map((text) => ({ text, evidenceExcerpt: "" })),
        };
      }
      return { raw, usage, attempts: 1, stopReason: "end_turn" };
    },
  };
}

export function createAnthropicQuestionGenerator(config: EvalConfig): QuestionGenerator {
  const call = createStructuredCaller(config);
  return {
    provider: "anthropic",
    modelId: config.model,
    promptVersion: QUESTION_PROMPT_VERSION,
    async generate(req) {
      const nonce = crypto.randomUUID().replace(/-/g, "").slice(0, 16);
      const { system, user } = buildQuestionPrompt(req, nonce);
      const out = await call({
        system,
        user,
        schema: QUESTION_OUTPUT_SCHEMA as unknown as Record<string, unknown>,
        maxOutputTokens: config.questionMaxOutputTokens,
        effort: config.questionEffort,
      });
      if (out.stopReason === "refusal") return { ...out, raw: { status: "insufficient", reason: "", questions: [] } };
      return out;
    },
  };
}

export function createQuestionGenerator(config: EvalConfig): QuestionGenerator {
  return config.provider === "mock" ? createMockQuestionGenerator() : createAnthropicQuestionGenerator(config);
}
