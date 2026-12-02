import { readConfig, type EvalConfig } from "./config.ts";
import { createEvaluator, type Evaluator } from "./evaluator.ts";
import { createLimiter, type Limiter } from "./limiter.ts";
import { createQuestionGenerator, type QuestionGenerator } from "./question-generator.ts";

/**
 * 서버 프로세스 하나가 공유하는 평가기·질문 생성기·한도 계산기. 개발 서버의 핫 리로드에서도 한도가 초기화되지 않도록
 * globalThis 에 둔다. 환경변수는 프로세스 시작 시 한 번 읽는다(바꾸면 서버를 다시 시작).
 * 평가와 질문 제안은 같은 한도(세션·IP·일일 비용)를 함께 쓴다.
 */

type Runtime = { config: EvalConfig; evaluator: Evaluator; generator: QuestionGenerator; limiter: Limiter };
const g = globalThis as unknown as { __bokkiEval?: Promise<Runtime> };

export function getRuntime(): Promise<Runtime> {
  g.__bokkiEval ??= (async () => {
    const config = readConfig();
    return { config, evaluator: await createEvaluator(config), generator: createQuestionGenerator(config), limiter: createLimiter(config.limits) };
  })();
  return g.__bokkiEval;
}
