"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/** 브라우저가 읽을 수 있는 XSRF-TOKEN 쿠키 값(백엔드가 /api/v1/me 응답에 심어 준다). */
function readCsrfToken(): string | null {
  const match = document.cookie.split("; ").find((c) => c.startsWith("XSRF-TOKEN="));
  return match ? decodeURIComponent(match.slice("XSRF-TOKEN=".length)) : null;
}

/** 로그아웃: 서버 세션을 지우고 로그인 화면으로 돌아간다. 변경 요청이라 CSRF 토큰 헤더가 필요하다. */
export function LogoutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function logout() {
    setBusy(true);
    try {
      if (!readCsrfToken()) await fetch("/api/v1/me", { credentials: "same-origin" }); // 토큰 쿠키를 받아 온다.
      const token = readCsrfToken();
      await fetch("/api/v1/auth/logout", {
        method: "POST",
        credentials: "same-origin",
        headers: token ? { "X-XSRF-TOKEN": token } : {},
      });
    } finally {
      // 로그아웃 뒤에는 로그인 화면으로 보내고, 캐시된 화면을 새로 받는다.
      router.replace("/login");
      router.refresh();
    }
  }

  return (
    <button
      type="button"
      onClick={logout}
      disabled={busy}
      className="cursor-pointer rounded-full px-3 py-1.5 text-[12px] font-semibold leading-4 tracking-[0.1px] text-muted hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-default disabled:opacity-60"
    >
      로그아웃
    </button>
  );
}
