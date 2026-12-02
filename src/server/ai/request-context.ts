import { NextResponse } from "next/server";

/**
 * 로그인 전 호출 제한용 요청 식별. 세션 쿠키(bokki_sid) + IP. 로그인 후에는 사용자 ID 로 바꾼다.
 * 평가와 질문 제안 API 가 함께 쓴다.
 */

const SID_COOKIE = "bokki_sid";
const SID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export type Session = { id: string; isNew: boolean };

export function readSession(request: Request): Session {
  const cookie = request.headers.get("cookie") ?? "";
  const found = cookie.split(";").map((c) => c.trim()).find((c) => c.startsWith(`${SID_COOKIE}=`));
  const value = found?.slice(SID_COOKIE.length + 1) ?? "";
  return SID_PATTERN.test(value) ? { id: value, isNew: false } : { id: crypto.randomUUID(), isNew: true };
}

/** 프록시 뒤에서는 첫 번째 x-forwarded-for 가 클라이언트다. (배포 시 신뢰할 프록시 설정을 확인할 것) */
export function readIp(request: Request): string {
  const xff = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return xff || request.headers.get("x-real-ip")?.trim() || "unknown";
}

/** JSON 응답에 새 세션 쿠키를 붙이고, 실패 응답이면 retry-after 를 붙인다. */
export function finish(body: unknown, status: number, session: Session, retryAfterSec?: number): NextResponse {
  const res = NextResponse.json(body, { status });
  if (status !== 200 && retryAfterSec) res.headers.set("retry-after", String(Math.ceil(retryAfterSec)));
  if (session.isNew) {
    res.cookies.set(SID_COOKIE, session.id, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 30, secure: process.env.NODE_ENV === "production" });
  }
  return res;
}
