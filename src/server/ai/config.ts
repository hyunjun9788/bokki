/**
 * AI 평가 설정. 모두 환경변수로 바꿀 수 있다(.env.example 참고).
 * 서버에서만 읽는다 — API 키는 절대 로그·응답에 내보내지 않는다.
 *
 * 이 폴더의 파일은 scripts/ 의 비교 도구(node)에서도 돌려야 해서 '@/' 별칭 대신 상대 경로(.ts)를 쓴다.
 */

export type EvalProviderName = "anthropic" | "mock";
export type EvalEffort = "low" | "medium" | "high";

export type EvalConfig = {
  provider: EvalProviderName;
  model: string;
  effort: EvalEffort;
  /** 질문 제안은 평가보다 단순해 생각을 덜 시킨다 */
  questionEffort: EvalEffort;
  maxOutputTokens: number;
  questionMaxOutputTokens: number;
  /** 시도 한 번의 제한 시간 */
  timeoutMs: number;
  /** 재시도를 포함한 전체 마감 */
  deadlineMs: number;
  /** 재시도를 포함한 최대 시도 횟수 */
  maxAttempts: number;
  limits: {
    sessionPerMinute: number;
    sessionPerDay: number;
    ipPerDay: number;
    /** 서버 전체 하루 비용 한도(원) */
    dailyBudgetKrw: number;
    maxConcurrent: number;
  };
  usdKrw: number;
  /** 사용량(메타데이터) 기록 파일. 빈 값이면 파일에는 쓰지 않는다. */
  usageLogFile: string;
};

type Env = Record<string, string | undefined>;

function int(v: string | undefined, fallback: number, min: number, max: number): number {
  const n = Number.parseInt(v ?? "", 10);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
}

export function readConfig(env: Env = process.env): EvalConfig {
  const hasKey = !!env.ANTHROPIC_API_KEY?.trim();
  const requested = env.EVAL_PROVIDER?.trim();
  const provider: EvalProviderName = requested === "mock" ? "mock" : requested === "anthropic" ? "anthropic" : hasKey ? "anthropic" : "mock";
  const effort = (["low", "medium", "high"] as const).find((e) => e === env.EVAL_EFFORT?.trim()) ?? "medium";
  return {
    provider,
    model: env.EVAL_MODEL?.trim() || "claude-haiku-5-5",
    effort,
    questionEffort: (["low", "medium", "high"] as const).find((e) => e === env.EVAL_QUESTION_EFFORT?.trim()) ?? "low",
    maxOutputTokens: int(env.EVAL_MAX_OUTPUT_TOKENS, 6000, 1000, 16000),
    questionMaxOutputTokens: int(env.EVAL_QUESTION_MAX_OUTPUT_TOKENS, 3000, 500, 8000),
    timeoutMs: int(env.EVAL_TIMEOUT_MS, 25_000, 1000, 120_000),
    deadlineMs: int(env.EVAL_DEADLINE_MS, 45_000, 1000, 180_000),
    maxAttempts: int(env.EVAL_MAX_ATTEMPTS, 2, 1, 4),
    limits: {
      sessionPerMinute: int(env.EVAL_LIMIT_SESSION_PER_MIN, 6, 1, 1000),
      sessionPerDay: int(env.EVAL_LIMIT_SESSION_PER_DAY, 40, 1, 100_000),
      ipPerDay: int(env.EVAL_LIMIT_IP_PER_DAY, 120, 1, 1_000_000),
      dailyBudgetKrw: int(env.EVAL_DAILY_BUDGET_KRW, 3000, 1, 100_000_000),
      maxConcurrent: int(env.EVAL_MAX_CONCURRENT, 4, 1, 100),
    },
    usdKrw: int(env.EVAL_USD_KRW, 1400, 100, 100_000),
    usageLogFile: env.EVAL_USAGE_LOG_FILE?.trim() ?? "",
  };
}
