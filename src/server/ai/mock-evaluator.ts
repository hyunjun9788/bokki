import { EVAL_MIN_ANSWER_CHARS, type EvalRequest } from "../../features/evaluation/types.ts";
import type { Evaluator } from "./evaluator.ts";

/**
 * 연습용 모의 평가기. 실제 AI 가 아니다 — 모델 제공자를 정하기 전에 평가 흐름(요청 → 검사 → 검토 항목)을
 * 끝까지 써 볼 수 있게 하는 단순 키워드 비교다. 화면에는 '연습용 모의 평가'로 표시한다.
 *
 * 이 평가기도 실제 모델과 똑같이 `validateEvaluation` 을 거친다.
 */

export const MOCK_MODEL_ID = "mock-keyword-v0";
export const MOCK_PROMPT_VERSION = "mock-0";

const JOSA = /(으로서|으로써|에서는|에게서|이라고|라고|으로|에서|에게|까지|부터|처럼|보다|이다|한다|된다|은|는|이|가|을|를|의|에|와|과|도|로)$/;
const MIN_SENTENCE_CHARS = 20;
const MAX_PER_KIND = 3;

function stem(word: string): string {
  const w = word.replace(JOSA, "");
  return w.length >= 2 ? w : word;
}

function keywords(text: string): string[] {
  const out = new Set<string>();
  for (const raw of text.split(/[^0-9A-Za-z가-힣]+/)) {
    if (raw.length < 2) continue;
    out.add(stem(raw));
  }
  return [...out];
}

function sentences(text: string): string[] {
  return text
    .split(/(?<=[.!?。])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= MIN_SENTENCE_CHARS);
}

const clip = (s: string, n = 160) => (s.length > n ? `${s.slice(0, n).trim()}…` : s);

export async function mockEvaluate(req: EvalRequest): Promise<unknown> {
  const answer = req.answerText.trim();
  if (req.drawing && answer.length < EVAL_MIN_ANSWER_CHARS) {
    return { status: "withheld", reason: "연습용 모의 평가는 그림을 읽지 못해 판단을 보류해요.", drawingReading: { elements: [], unclear: [] } };
  }
  if (answer.length < EVAL_MIN_ANSWER_CHARS) {
    return { status: "withheld", reason: `답안이 ${EVAL_MIN_ANSWER_CHARS}자보다 짧아 판단을 보류해요. 조금 더 써 보고 다시 요청해 주세요.` };
  }
  const answerKeys = keywords(answer);

  if (req.basis === "material") {
    const picked = sentences(req.materialText);
    if (picked.length === 0) {
      return { status: "withheld", reason: "등록한 자료가 짧거나 문장이 부족해 근거를 연결할 수 없어요. 자료를 보충해 주세요." };
    }
    const items: { kind: "strength" | "gap" | "check"; text: string; evidenceExcerpt: string }[] = [];
    const count = { strength: 0, gap: 0, check: 0 };
    for (const s of picked) {
      const keys = keywords(s);
      if (keys.length === 0) continue;
      const hit = keys.filter((k) => answerKeys.some((a) => a.includes(k) || k.includes(a))).length / keys.length;
      const kind = hit >= 0.5 ? "strength" : hit < 0.2 ? "gap" : "check";
      if (count[kind] >= MAX_PER_KIND) continue;
      count[kind] += 1;
      items.push({
        kind,
        evidenceExcerpt: s,
        text:
          kind === "strength"
            ? "자료의 이 내용을 자기 말로 잘 옮겨 설명했어요."
            : kind === "gap"
              ? "자료에 있는 이 내용이 답안에 보이지 않아요. 빠뜨렸는지 확인해 보세요."
              : "자료의 이 내용과 표현이 달라 보여요. 같은 뜻인지 자료와 비교해 보세요.",
      });
    }
    const nextQuestions = items
      .filter((i) => i.kind !== "strength")
      .slice(0, 2)
      .map((i) => `자료의 “${clip(i.evidenceExcerpt, 40)}” 부분을 보지 않고 다시 설명해 보세요.`);
    return { status: "ok", items, nextQuestions };
  }

  // 자료 없음: 사용자가 읽은 책의 범위를 알 수 없으므로 내용이 빠졌다고 단정하지 않는다. 확인할 거리만 제안한다.
  const freq = new Map<string, number>();
  for (const k of keywords(answer)) freq.set(k, (freq.get(k) ?? 0) + 1);
  const terms = [...freq.keys()].filter((k) => k.length >= 2).slice(0, 3);
  const items = [
    {
      kind: "check" as const,
      text: terms.length
        ? `답안에 쓴 용어(${terms.map((t) => `‘${t}’`).join(", ")})의 뜻과 쓰임이 맞는지 교재나 믿을 만한 자료와 대조해 보세요.`
        : "답안에 쓴 핵심 용어의 뜻과 쓰임이 맞는지 교재나 믿을 만한 자료와 대조해 보세요.",
      evidenceExcerpt: null,
    },
    {
      kind: "check" as const,
      text: "AI 일반 지식을 기준으로 한 제안이에요. 읽으신 책과 표현이 다를 수 있으니 교재 확인이 필요해요.",
      evidenceExcerpt: null,
    },
  ];
  return {
    status: "ok",
    items,
    nextQuestions: [`${req.title}에서 이어지는 단계나 과정을 순서대로 설명해 보세요.`, `${req.title}와 헷갈리기 쉬운 개념과의 차이를 설명해 보세요.`],
  };
}

export function createMockEvaluator(): Evaluator {
  return {
    provider: "mock",
    modelId: MOCK_MODEL_ID,
    promptVersion: MOCK_PROMPT_VERSION,
    async evaluate(req) {
      return { raw: await mockEvaluate(req), usage: { inputTokens: 0, outputTokens: 0 }, attempts: 1, stopReason: "end_turn" };
    },
  };
}
