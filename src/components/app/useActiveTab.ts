"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import type { IconName } from "./icons";

/**
 * 서비스 메뉴 3개. 상단 바(PC)와 하단 탭(모바일)이 함께 쓴다.
 * - 오늘의 복습 / 검토 대기: 홈(/app) 안의 섹션. scrollId 는 StudyHome 의 섹션 id 와 맞춰야 한다.
 * - 내 학습 주제: 전용 화면(/app/topics).
 * TODO: '검토 대기'가 전용 화면으로 커지면 해당 경로로 바꾼다.
 */
export const NAV_ITEMS = [
  { key: "today", label: "오늘의 복습", short: "오늘의 복습", href: "/app#today-review", scrollId: "today-review", icon: "calendar" },
  { key: "topics", label: "내 학습 주제", short: "내 학습", href: "/app/topics", scrollId: null, icon: "folder" },
  { key: "review", label: "검토 대기", short: "검토 대기", href: "/app#review-items", scrollId: "review-items", icon: "fact" },
] as const satisfies readonly {
  key: string;
  label: string;
  short: string;
  href: string;
  scrollId: string | null;
  icon: IconName;
}[];

export type NavKey = (typeof NAV_ITEMS)[number]["key"];

/** 세 메뉴가 있는 화면(홈, 내 학습 주제)인지. 작성·복습 화면에서는 하단 탭을 숨긴다. */
export function isTabPage(pathname: string): boolean {
  return pathname === "/app" || pathname === "/app/topics" || pathname.startsWith("/app/topics/");
}

/** 지금 화면에서 강조할 메뉴. 홈에서는 스크롤 위치에 맞춰 바뀐다. */
export function useActiveTab(): NavKey | null {
  const pathname = usePathname();
  const onHome = pathname === "/app";
  const [activeScroll, setActiveScroll] = useState<string>("today-review");

  useEffect(() => {
    if (!onHome) return;
    const els = NAV_ITEMS.map((t) => (t.scrollId ? document.getElementById(t.scrollId) : null)).filter(
      (el): el is HTMLElement => el !== null,
    );
    if (els.length === 0) return;
    // 화면 위쪽 1/3 지점에 걸친 섹션을 현재 메뉴로 본다.
    const io = new IntersectionObserver(
      (entries) => {
        const top = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (top) setActiveScroll(top.target.id);
      },
      { rootMargin: "-15% 0px -65% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [onHome]);

  if (pathname === "/app/topics" || pathname.startsWith("/app/topics/")) return "topics";
  if (onHome) return NAV_ITEMS.find((t) => t.scrollId === activeScroll)?.key ?? "today";
  return null;
}
