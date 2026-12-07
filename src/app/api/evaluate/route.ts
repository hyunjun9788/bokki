import { NextResponse } from "next/server";
import {
  EVAL_ANSWER_MAX_CHARS,
  EVAL_DRAWING_CORRECTION_MAX_CHARS,
  EVAL_DRAWING_PNG_MAX_CHARS,
  EVAL_DRAWING_STRUCTURE_MAX_CHARS,
  EVAL_MATERIAL_MAX_CHARS,
  type EvalBasis,
  type EvalDrawing,
  type EvalRequest,
} from "@/features/evaluation/types";
import { runEvaluation } from "@/server/ai/evaluate-service";
import { finish, readIp, readUserId } from "@/server/ai/request-context";
import { getRuntime } from "@/server/ai/runtime";

/**
 * 평가 요청(기획서 5.3). 입력 검증 → 모드 확인 → [호출 제한 → 평가기 → 결과 형식·근거 검사 → 비용 기록] → 응답.
 *
 * - 답안·자료 원문, 그림, API 키는 로그에 남기지 않는다(CLAUDE.md: 이벤트 로그에 원문·개인정보 금지).
 * - 평가기는 환경변수로 고른다(EVAL_PROVIDER / EVAL_MODEL, .env.example). 키가 없으면 연습용 모의 평가기.
 * - 호출 제한은 로그인한 사용자 ID + IP 로 센다(src/proxy.ts 가 로그인을 확인해 사용자 ID 를 넘긴다). 결과 저장은 브라우저가 한다.
 */

const BASES: readonly EvalBasis[] = ["material", "general"];
function bad(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return bad("요청 형식이 올바르지 않아요.");
  }
  if (typeof body !== "object" || body === null) return bad("요청 형식이 올바르지 않아요.");
  const b = body as Record<string, unknown>;

  const basis = BASES.find((x) => x === b.basis);
  if (!basis) return bad("근거 유형(basis)이 필요해요.");
  const str = (v: unknown) => (typeof v === "string" ? v : "");
  const req: EvalRequest = {
    basis,
    title: str(b.title).trim().slice(0, 100),
    question: str(b.question).trim().slice(0, 500),
    answerText: str(b.answerText).trim(),
    materialText: basis === "material" ? str(b.materialText).trim() : "",
  };
  if (!req.title) return bad("주제가 필요해요.");
  if (b.drawing !== undefined && b.drawing !== null) {
    const d = b.drawing as Record<string, unknown>;
    const drawing: EvalDrawing = {
      png: str(d.png),
      structure: str(d.structure).slice(0, EVAL_DRAWING_STRUCTURE_MAX_CHARS),
      correction: str(d.correction).trim().slice(0, EVAL_DRAWING_CORRECTION_MAX_CHARS),
    };
    if (drawing.png.length > EVAL_DRAWING_PNG_MAX_CHARS) return bad("그림이 너무 커요. 일부를 지우고 다시 시도해 주세요.", 413);
    // PNG 파일 머리글(base64)인지 확인한다.
    if (!/^iVBORw0KGgo[A-Za-z0-9+/]+={0,2}$/.test(drawing.png)) return bad("그림 형식이 올바르지 않아요.");
    req.drawing = drawing;
  }
  if (!req.answerText && !req.drawing) return bad("평가할 답안이 비어 있어요.");
  if (req.answerText.length > EVAL_ANSWER_MAX_CHARS) return bad(`답안은 ${EVAL_ANSWER_MAX_CHARS.toLocaleString()}자까지 평가할 수 있어요.`, 413);
  if (req.materialText.length > EVAL_MATERIAL_MAX_CHARS) return bad(`자료는 ${EVAL_MATERIAL_MAX_CHARS.toLocaleString()}자까지 평가에 쓸 수 있어요.`, 413);
  if (basis === "material" && !req.materialText) return bad("내 자료 기준 평가에는 자료가 필요해요.");

  const userId = readUserId(request);
  if (!userId) return bad("로그인이 필요해요.", 401);
  let result;
  try {
    const rt = await getRuntime();
    result = await runEvaluation(req, { sessionId: userId, ip: readIp(request) }, rt);
  } catch {
    return bad("평가하지 못했어요. 잠시 뒤 다시 시도해 주세요.", 500);
  }

  return finish(result.body, result.status, result.status === 200 ? undefined : result.retryAfterSec);
}
