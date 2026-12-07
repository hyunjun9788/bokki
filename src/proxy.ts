import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { USER_ID_HEADER } from "@/server/ai/request-context";

/** Spring 백엔드(backend/) 주소. next.config.ts 의 rewrites 와 같은 값을 쓴다. */
const BACKEND_URL = process.env.BACKEND_URL ?? "http://localhost:8080";

/**
 * 로그인하지 않은 요청을 막는다.
 * 쿠키가 있는지만 보지 않고 백엔드 GET /api/v1/me 로 세션이 살아 있는지 확인한다(쿠키는 위조·만료될 수 있다).
 * - 서비스 화면: 로그인 화면(/login)으로 보낸다.
 * - AI 라우트(/api/evaluate, /api/questions): 401 JSON 으로 답한다.
 */
export async function proxy(request: NextRequest) {
  const isApi = request.nextUrl.pathname.startsWith("/api/");

  let status = 0;
  let userId = "";
  try {
    const res = await fetch(`${BACKEND_URL}/api/v1/me`, {
      headers: { cookie: request.headers.get("cookie") ?? "" },
      cache: "no-store",
    });
    status = res.status;
    if (status === 200) userId = String(((await res.json()) as { id?: unknown }).id ?? "");
  } catch {
    // 백엔드에 닿지 못하면 로그인 여부를 확인할 수 없으니 통과시키지 않는다.
    return isApi
      ? NextResponse.json({ error: "서버에 연결하지 못했어요. 잠시 뒤 다시 시도해 주세요." }, { status: 503 })
      : NextResponse.redirect(new URL("/login?error=1", request.url));
  }

  if (status === 200 && userId) {
    // 클라이언트가 보낸 값은 덮어쓴다. AI 라우트는 이 헤더로 사용자별 한도를 센다.
    const headers = new Headers(request.headers);
    headers.set(USER_ID_HEADER, userId);
    return NextResponse.next({ request: { headers } });
  }

  return isApi
    ? NextResponse.json({ error: "로그인이 필요해요." }, { status: 401 })
    : NextResponse.redirect(new URL("/login", request.url));
}

export const config = {
  matcher: [
    "/home",
    "/feedback",
    "/review",
    "/review-items",
    "/topics/:path*",
    "/api/evaluate",
    "/api/questions",
  ],
};
