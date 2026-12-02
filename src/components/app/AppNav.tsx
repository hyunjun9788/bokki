"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AppIcon, type IconName } from "./icons";

// TODO: '내 학습'·'오개념'은 전용 화면이 생기면 해당 경로로 바꾼다. 지금은 홈의 섹션으로 이동한다.
const ITEMS: { href: string; label: string; icon: IconName; home?: boolean }[] = [
  { href: "/app", label: "홈", icon: "home", home: true },
  { href: "/app#recent-study", label: "내 학습", icon: "book" },
  { href: "/app#today-review", label: "오늘의 복습", icon: "calendar" },
  { href: "/app#recheck", label: "확인할 개념", icon: "warning" },
];

export function AppNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="서비스 메뉴" className="flex gap-0.5 overflow-x-auto [scrollbar-width:none] lg:flex-col lg:gap-1 [&::-webkit-scrollbar]:hidden">
      {ITEMS.map((item) => {
        const current = item.home && pathname === "/app";
        return (
          <Link
            key={item.label}
            href={item.href}
            aria-current={current ? "page" : undefined}
            className={`flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-2 lg:gap-2 lg:px-3 text-[14px] font-semibold leading-5 tracking-[0.1px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
              current ? "bg-brand-50 text-brand-900" : "text-muted hover:bg-surface-2"
            }`}
          >
            <AppIcon name={item.icon} />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
