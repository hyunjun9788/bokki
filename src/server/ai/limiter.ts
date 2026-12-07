import type { EvalConfig } from "./config.ts";

/**
 * 호출 제한. 로그인한 사용자 ID(아래 sessionId 인자) + IP 로 센다. EVAL_LIMIT_SESSION_* 은 사용자 한도다.
 *
 * 메모리 기반이라 서버 인스턴스마다 따로 센다 — 개발·단일 서버용이다.
 * AWS 에서 인스턴스를 여러 개 띄우면 Redis/DB 로 옮겨야 한도가 정확해진다(TODO: DB 연결 단계).
 * 계정을 여러 개 만들어 우회하는 것은 IP 한도와 전체 비용 한도가 막는다.
 */

export type LimitDecision =
  | { ok: true; release: () => void }
  | { ok: false; reason: "session_minute" | "session_day" | "ip_day" | "budget" | "busy"; retryAfterSec: number };

export type Limiter = {
  /** 호출 직전에 부른다. 통과하면 한도를 하나 차지하고 release 를 돌려준다(반드시 호출). */
  acquire(sessionId: string, ip: string, estimatedKrw: number): LimitDecision;
  /** 실제 비용(원)을 기록해 일일 예산에 반영한다. */
  record(actualKrw: number): void;
  snapshot(): { spentKrw: number; inflight: number };
};

const MIN = 60_000;
const DAY = 24 * 60 * MIN;

/** 한국 시간 기준 날짜 키 — 예산은 자정에 초기화한다. */
const dayKey = (now: number) => new Date(now + 9 * 60 * MIN).toISOString().slice(0, 10);
const secondsToKstMidnight = (now: number) => Math.max(1, Math.ceil((DAY - ((now + 9 * 60 * MIN) % DAY)) / 1000));

export function createLimiter(config: EvalConfig["limits"], clock: () => number = Date.now): Limiter {
  const sessionHits = new Map<string, number[]>();
  const ipHits = new Map<string, number[]>();
  let budgetDay = dayKey(clock());
  let spentKrw = 0;
  let inflight = 0;
  let inflightKrw = 0;

  const prune = (hits: number[], now: number, windowMs: number) => {
    while (hits.length && now - hits[0] >= windowMs) hits.shift();
  };
  const sweep = (m: Map<string, number[]>, now: number) => {
    if (m.size < 5000) return;
    for (const [k, v] of m) {
      prune(v, now, DAY);
      if (!v.length) m.delete(k);
    }
  };

  return {
    acquire(sessionId, ip, estimatedKrw) {
      const now = clock();
      if (dayKey(now) !== budgetDay) {
        budgetDay = dayKey(now);
        spentKrw = 0;
      }
      sweep(sessionHits, now);
      sweep(ipHits, now);

      if (spentKrw + inflightKrw + estimatedKrw > config.dailyBudgetKrw) return { ok: false, reason: "budget", retryAfterSec: secondsToKstMidnight(now) };
      if (inflight >= config.maxConcurrent) return { ok: false, reason: "busy", retryAfterSec: 5 };

      const s = sessionHits.get(sessionId) ?? [];
      const i = ipHits.get(ip) ?? [];
      prune(s, now, DAY);
      prune(i, now, DAY);
      if (i.length >= config.ipPerDay) return { ok: false, reason: "ip_day", retryAfterSec: Math.ceil((DAY - (now - i[0])) / 1000) };
      if (s.length >= config.sessionPerDay) return { ok: false, reason: "session_day", retryAfterSec: Math.ceil((DAY - (now - s[0])) / 1000) };
      const lastMinute = s.filter((t) => now - t < MIN);
      if (lastMinute.length >= config.sessionPerMinute) return { ok: false, reason: "session_minute", retryAfterSec: Math.ceil((MIN - (now - lastMinute[0])) / 1000) };

      s.push(now);
      i.push(now);
      sessionHits.set(sessionId, s);
      ipHits.set(ip, i);
      inflight += 1;
      inflightKrw += estimatedKrw;
      let released = false;
      return {
        ok: true,
        release() {
          if (released) return;
          released = true;
          inflight -= 1;
          inflightKrw -= estimatedKrw;
        },
      };
    },
    record(actualKrw) {
      if (dayKey(clock()) !== budgetDay) {
        budgetDay = dayKey(clock());
        spentKrw = 0;
      }
      spentKrw += Math.max(0, actualKrw);
    },
    snapshot: () => ({ spentKrw, inflight }),
  };
}

export const LIMIT_MESSAGES: Record<Exclude<LimitDecision, { ok: true }>["reason"], string> = {
  session_minute: "AI 확인을 너무 자주 요청했어요. 잠시 뒤 다시 시도해 주세요.",
  session_day: "오늘 쓸 수 있는 AI 확인 횟수를 모두 사용했어요. 내일 다시 이용해 주세요.",
  ip_day: "이 네트워크에서 오늘 요청할 수 있는 AI 확인 횟수를 넘었어요. 내일 다시 이용해 주세요.",
  budget: "오늘 AI 확인 이용량이 가득 찼어요. 내일 다시 이용해 주세요. (쓴 내용은 그대로 남아 있어요.)",
  busy: "지금 AI 확인 요청이 몰려 있어요. 잠시 뒤 다시 시도해 주세요.",
};
