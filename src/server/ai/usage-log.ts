import { appendFile, mkdir } from "node:fs/promises";
import path from "node:path";

/**
 * 사용량 기록(기획서 12장 이벤트: 평가 요청·성공·실패, 모드별 원가·응답 시간).
 * 메타데이터만 남긴다 — 답안·자료 원문, 주제, API 키, 세션/IP 원본은 절대 넣지 않는다.
 * DB 연결 전에는 줄 단위 JSON 파일(.data/, git 제외)과 서버 콘솔에 남기고, 이후 usageEvents 테이블로 옮긴다.
 */

export type UsageEvent = {
  at: string;
  /** 무엇을 요청했는지(원문 아님) */
  task: "evaluate" | "questions";
  outcome: "success" | "withheld" | "error" | "limited";
  basis: "material" | "general";
  provider: string;
  model: string;
  promptVersion: string;
  inputTokens: number;
  outputTokens: number;
  costKrw: number;
  costKnown: boolean;
  latencyMs: number;
  attempts: number;
  /** 오류·제한 코드(원문 없음) */
  code?: string;
  /** 입력 크기(글자 수)만 — 내용 아님 */
  answerChars: number;
  materialChars: number;
  /** 그림을 함께 보냈는지(그림 내용은 기록하지 않는다) */
  hasDrawing?: boolean;
};

export async function recordUsage(event: UsageEvent, file: string): Promise<void> {
  // 콘솔에는 한 줄 요약만. (원문 없음)
  console.info(
    `[${event.task === "questions" ? "q" : "eval"}] ${event.outcome} ${event.basis} ${event.model} in=${event.inputTokens} out=${event.outputTokens} ` +
      `krw=${event.costKrw.toFixed(2)}${event.costKnown ? "" : "?"} ${event.latencyMs}ms try=${event.attempts}${event.code ? ` ${event.code}` : ""}`,
  );
  if (!file) return;
  try {
    const abs = path.resolve(process.cwd(), file);
    await mkdir(path.dirname(abs), { recursive: true });
    await appendFile(abs, `${JSON.stringify(event)}\n`, "utf8");
  } catch {
    // 기록 실패가 평가를 막으면 안 된다.
  }
}
