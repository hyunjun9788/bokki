"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AppIcon } from "@/shared/ui/icons";
import { isTabPage, NAV_ITEMS, useActiveTab } from "./useActiveTab";

/** 모바일 하단 탭. 홈과 내 학습 주제 화면에서만 보인다(작성·복습 화면은 화면을 넓게 쓴다). */
export function AppBottomNav() {
  const pathname = usePathname();
  const active = useActiveTab();
  if (!isTabPage(pathname)) return null;

  return (
    <>
      {/* 고정된 탭이 내용을 가리지 않도록 같은 높이를 비워 둔다. */}
      <div aria-hidden className="h-[calc(4rem+env(safe-area-inset-bottom))] md:hidden" />
      <nav
        aria-label="하단 메뉴"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-3 gap-1 border-t border-line bg-white px-4 pb-[env(safe-area-inset-bottom)] pt-1 md:hidden"
      >
        {NAV_ITEMS.map((t) => {
          const current = active === t.key;
          return (
            <Link
              key={t.key}
              href={t.href}
              aria-current={current ? (t.scrollId ? "location" : "page") : undefined}
              className={`flex flex-col items-center gap-0.5 rounded-lg py-2 text-[11px] font-medium leading-[14px] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-brand ${
                current ? "text-brand" : "text-muted"
              }`}
            >
              <AppIcon name={t.icon} size={22} />
              {t.short}
            </Link>
          );
        })}
      </nav>
    </>
  );
}
