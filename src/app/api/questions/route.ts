import { NextResponse } from "next/server";
import type { QuestionBasis, QuestionRequest } from "@/features/questions/api-types";
import { runQuestionSuggestion } from "@/server/ai/question-service";
import { finish, readIp, readUserId } from "@/server/ai/request-context";
import { getRuntime } from "@/server/ai/runtime";

/**
 * 질문 제안 요청(기획서 4장). 입력 검증 → 모드 확인 → [호출 제한 → 생성기 → 결과 형식·근거 검사 → 비용 기록] → 응답.
 * 원문(주제·자료)과 API 키는 로그에 남기지 않는다. 호출 제한은 평가 API 와 함께 센다.
 */

const BASES: readonly QuestionBasis[] = ["material", "general"];
const MATERIAL_MAX_CHARS = 20000;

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
  const req: QuestionRequest = {
    basis,
    title: str(b.title).trim().slice(0, 100),
    purpose: basis === "general" ? str(b.purpose).trim().slice(0, 100) : "",
    scope: basis === "general" ? str(b.scope).trim().slice(0, 100) : "",
    materialText: basis === "material" ? str(b.materialText).trim() : "",
  };
  if (!req.title) return bad("주제가 필요해요.");
  if (req.materialText.length > MATERIAL_MAX_CHARS) return bad(`자료는 ${MATERIAL_MAX_CHARS.toLocaleString()}자까지 쓸 수 있어요.`, 413);

  const userId = readUserId(request);
  if (!userId) return bad("로그인이 필요해요.", 401);
  let result;
  try {
    const rt = await getRuntime();
    result = await runQuestionSuggestion(req, { sessionId: userId, ip: readIp(request) }, rt);
  } catch {
    return bad("질문을 만들지 못했어요. 잠시 뒤 다시 시도해 주세요.", 500);
  }
  return finish(result.body, result.status, result.status === 200 ? undefined : result.retryAfterSec);
}
