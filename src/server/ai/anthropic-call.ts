import Anthropic from "@anthropic-ai/sdk";
import type { EvalConfig, EvalEffort } from "./config.ts";
import { EvaluatorError, type EvaluatorErrorCode, type EvaluatorOutput } from "./evaluator.ts";
import type { Usage } from "./pricing.ts";

/**
 * Anthropic 구조화 호출 공통부(평가·질문 제안이 함께 쓴다).
 * 재시도는 SDK 가 아니라 여기서 직접 제한한다(maxRetries 0) — 시도 횟수와 전체 마감 시간을 우리가 정하고 기록하기 위해서다.
 *
 *  - 출력은 구조화 출력(output_config.format = JSON 스키마)으로 고정한다. 강제 tool_choice 는 쓰지 않는다
 *    (Sonnet 5.5 등은 강제 tool_choice 를 400 으로 거절한다).
 *  - temperature 등 샘플링 값은 보내지 않는다(Haiku 5.5 / Sonnet 5.5 는 기본값 외를 400 으로 거절한다).
 *  - thinking 은 기본(적응형)에 맡기고, 깊이는 effort 로만 조절한다. 생각 토큰도 max_tokens 에 포함된다.
 *  - 요청·응답 원문, API 키는 로그에 남기지 않는다.
 */

export type StructuredCall = {
  system: string;
  user: string;
  /** 함께 보낼 PNG(base64) */
  imagePng?: string;
  schema: Record<string, unknown>;
  maxOutputTokens: number;
  effort: EvalEffort;
};

const MAX_BACKOFF_MS = 4000;

function classify(err: unknown): { code: EvaluatorErrorCode; detail: string; retryAfterSec: number | null } {
  if (err instanceof Anthropic.APIConnectionTimeoutError) return { code: "timeout", detail: "request timeout", retryAfterSec: null };
  if (err instanceof Anthropic.APIConnectionError) return { code: "network", detail: "connection error", retryAfterSec: null };
  if (err instanceof Anthropic.APIError) {
    const status = typeof err.status === "number" ? err.status : 0;
    const raw = err.headers?.get?.("retry-after");
    const sec = raw ? Number.parseFloat(raw) : NaN;
    const retryAfterSec = Number.isFinite(sec) && sec >= 0 ? sec : null;
    const detail = `http ${status}`; // 메시지 본문은 남기지 않는다.
    if (status === 429) return { code: "rate_limited", detail, retryAfterSec };
    if (status === 529) return { code: "overloaded", detail, retryAfterSec };
    if (status === 401 || status === 402 || status === 403) return { code: "auth", detail, retryAfterSec: null };
    if (status === 408) return { code: "timeout", detail, retryAfterSec };
    if (status >= 500) return { code: "upstream", detail, retryAfterSec };
    return { code: "bad_request", detail, retryAfterSec: null };
  }
  return { code: "network", detail: "unexpected error", retryAfterSec: null };
}

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** 거절(refusal)이면 raw 는 null 이고 stopReason 이 "refusal" 이다 — 호출한 쪽이 알맞게 처리한다. */
export function createStructuredCaller(config: EvalConfig): (call: StructuredCall) => Promise<EvaluatorOutput> {
  const apiKey = process.env.ANTHROPIC_API_KEY?.trim();
  // 키가 없으면 첫 호출에서 auth 오류로 실패한다(생성 시점에 던지지 않아 라우트가 안내 문구를 줄 수 있다).
  const client = new Anthropic({ apiKey: apiKey || "missing", maxRetries: 0, timeout: config.timeoutMs });

  return async (call) => {
    if (!apiKey) throw new EvaluatorError("auth", "ANTHROPIC_API_KEY not set", 0);

    const started = Date.now();
    const spent: Usage = { inputTokens: 0, outputTokens: 0 };
    let last: EvaluatorError | null = null;

    for (let attempt = 1; attempt <= config.maxAttempts; attempt++) {
      const remaining = config.deadlineMs - (Date.now() - started);
      if (remaining <= 500) break;
      try {
        const res = await client.messages.create(
          {
            model: config.model,
            max_tokens: call.maxOutputTokens,
            system: call.system,
            messages: [
              {
                role: "user",
                content: call.imagePng
                  ? [
                      { type: "image", source: { type: "base64", media_type: "image/png", data: call.imagePng } },
                      { type: "text", text: call.user },
                    ]
                  : call.user,
              },
            ],
            output_config: { effort: call.effort, format: { type: "json_schema", schema: call.schema } },
          },
          { timeout: Math.min(config.timeoutMs, remaining) },
        );
        spent.inputTokens += res.usage.input_tokens;
        spent.outputTokens += res.usage.output_tokens;

        if (res.stop_reason === "max_tokens") throw new EvaluatorError("truncated", "max_tokens", attempt, { ...spent });
        if (res.stop_reason === "refusal") return { raw: null, usage: { ...spent }, attempts: attempt, stopReason: res.stop_reason };
        const block = res.content.find((b): b is Anthropic.TextBlock => b.type === "text");
        let raw: unknown;
        try {
          raw = JSON.parse(block?.text ?? "");
        } catch {
          throw new EvaluatorError("bad_output", "not json", attempt, { ...spent });
        }
        return { raw, usage: { ...spent }, attempts: attempt, stopReason: res.stop_reason };
      } catch (e) {
        let err: EvaluatorError;
        if (e instanceof EvaluatorError) err = e;
        else {
          const c = classify(e);
          err = new EvaluatorError(c.code, c.detail, attempt, { ...spent }, c.retryAfterSec);
        }
        last = err;
        if (!err.retryable || attempt >= config.maxAttempts) break;
        // 짧은 백오프(+지터). 제공자가 retry-after 를 주면 따르되 전체 마감을 넘기지 않는다.
        const backoff = Math.min(MAX_BACKOFF_MS, 500 * 2 ** (attempt - 1) + Math.random() * 250);
        const wait = Math.max(backoff, (err.retryAfterSec ?? 0) * 1000);
        if (Date.now() - started + wait >= config.deadlineMs) break;
        await sleep(wait);
      }
    }
    const final = last ?? new EvaluatorError("timeout", "deadline", 0);
    throw new EvaluatorError(final.code, final.detail, final.attempts, { ...spent }, final.retryAfterSec);
  };
}
