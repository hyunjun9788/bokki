/**
 * 모델별 토큰 단가(USD / 100만 토큰)와 비용 환산. 가격은 바뀔 수 있어 확인한 날짜를 함께 적는다.
 * 확인: 2026-11-03 기준 공식 가격표. 새 모델은 아래 표에 추가한다 — 표에 없는 모델은 비용을 '알 수 없음'으로
 * 기록하고 가장 비싼 단가(안전하게 높게)로 예산을 센다.
 */

export type Usage = { inputTokens: number; outputTokens: number };

type Rate = { inUsd: number; outUsd: number };
type Price = Rate & {
  /** 프롬프트가 이 토큰 수를 넘으면 쓰는 단가(Haiku 5.5: 100K 초과) */
  longPrompt?: { aboveTokens: number } & Rate;
};

export const PRICES: Record<string, Price> = {
  "claude-haiku-5-5": { inUsd: 0.1, outUsd: 0.5, longPrompt: { aboveTokens: 100_000, inUsd: 0.5, outUsd: 2.5 } },
  "claude-sonnet-5-5": { inUsd: 2, outUsd: 10 },
  "claude-opus-5-5": { inUsd: 4, outUsd: 20 },
};

/** 표에 없는 모델의 예산 계산용 단가(표에서 가장 비싼 값 이상) */
const UNKNOWN_RATE: Rate = { inUsd: 10, outUsd: 50 };

export function isKnownModel(model: string): boolean {
  return model in PRICES;
}

export function estimateCostUsd(model: string, usage: Usage): number {
  const price = PRICES[model];
  let rate: Rate = UNKNOWN_RATE;
  if (price) rate = price.longPrompt && usage.inputTokens > price.longPrompt.aboveTokens ? price.longPrompt : price;
  return (usage.inputTokens * rate.inUsd + usage.outputTokens * rate.outUsd) / 1_000_000;
}

export const estimateCostKrw = (model: string, usage: Usage, usdKrw: number) => estimateCostUsd(model, usage) * usdKrw;

/** 글자 수로 대충 어림한 입력 토큰(한글은 토큰이 더 많이 나온다). 호출 전 예산 확인용이며 기록에는 쓰지 않는다. */
export const roughTokens = (chars: number) => Math.ceil(chars * 1.2);
