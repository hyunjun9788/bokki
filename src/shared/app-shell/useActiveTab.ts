"use client";

import { usePathname } from "next/navigation";
import type { IconName } from "@/shared/ui/icons";

/**
 * 서비스 메뉴 3개. 상단 바(PC)와 하단 탭(모바일)이 함께 쓴다. 메뉴 하나가 화면 하나다.
 */
export const NAV_ITEMS = [
  { key: "today", label: "오늘의 복습", short: "오늘의 복습", href: "/home", icon: "calendar" },
  { key: "topics", label: "내 학습", short: "내 학습", href: "/topics", icon: "folder" },
  { key: "review", label: "복습할 개념", short: "복습할 개념", href: "/review-items", icon: "fact" },
] as const satisfies readonly {
  key: string;
  label: string;
  short: string;
  href: string;
  icon: IconName;
}[];

export type NavKey = (typeof NAV_ITEMS)[number]["key"];

/** 지금 화면이 해당하는 메뉴. 메뉴가 없는 화면(작성·복습)이면 null. */
function tabOf(pathname: string): NavKey | null {
  return NAV_ITEMS.find((t) => pathname === t.href)?.key ?? null;
}

/** 세 메뉴 화면(오늘의 복습, 내 학습, 검토 대기)인지. 작성·복습 화면에서는 하단 탭을 숨긴다. */
export function isTabPage(pathname: string): boolean {
  return tabOf(pathname) !== null;
}

/** 지금 화면에서 강조할 메뉴. */
export function useActiveTab(): NavKey | null {
  return tabOf(usePathname());
}
