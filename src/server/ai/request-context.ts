import { NextResponse } from "next/server";

/**
 * 호출 제한용 요청 식별. 로그인한 사용자 ID + IP. 평가와 질문 제안 API 가 함께 쓴다.
 *
 * 사용자 ID 는 src/proxy.ts 가 백엔드(/api/v1/me)로 로그인을 확인한 뒤 요청 헤더로 넣어 준다.
 * proxy 는 이 라우트들보다 먼저 돌며 헤더를 항상 덮어쓰므로, 클라이언트가 보낸 값은 쓰이지 않는다
 * (그래서 proxy.ts 의 matcher 에 이 라우트들이 반드시 있어야 한다).
 */

export const USER_ID_HEADER = "x-bokki-user-id";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** 로그인한 사용자 ID. 없으면 null(호출하는 쪽에서 401 로 답한다). */
export function readUserId(request: Request): string | null {
  const value = request.headers.get(USER_ID_HEADER) ?? "";
  return UUID_PATTERN.test(value) ? value : null;
}

/** 프록시 뒤에서는 첫 번째 x-forwarded-for 가 클라이언트다. (배포 시 신뢰할 프록시 설정을 확인할 것) */
export function readIp(request: Request): string {
  const xff = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return xff || request.headers.get("x-real-ip")?.trim() || "unknown";
}

/** JSON 응답을 만들고, 실패 응답이면 retry-after 를 붙인다. */
export function finish(body: unknown, status: number, retryAfterSec?: number): NextResponse {
  const res = NextResponse.json(body, { status });
  if (status !== 200 && retryAfterSec) res.headers.set("retry-after", String(Math.ceil(retryAfterSec)));
  return res;
}
