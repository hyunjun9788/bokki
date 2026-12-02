import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/landing/ui";

// 로그인 전 단계의 서비스 화면은 검색에 노출하지 않는다.
export const metadata: Metadata = {
  title: { default: "보끼와 복기", template: "%s · 보끼와 복기" },
  robots: { index: false, follow: false },
};

export default function AppLayout({ children }: LayoutProps<"/app">) {
  return (
    <div className="flex min-h-dvh flex-col bg-surface">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex h-[44px] w-full max-w-[1024px] items-center justify-between px-4">
          <Link href="/app" className="flex items-center gap-2">
            <span className="flex size-7 items-center justify-center rounded-md bg-brand">
              <Icon name="header-logo" />
            </span>
            <span className="text-base font-semibold leading-[22px] text-ink">보끼와 복기</span>
          </Link>
          <nav aria-label="서비스 메뉴">
            <Link href="/app" className="px-2 py-1 text-[12px] font-semibold leading-4 text-muted hover:text-ink">
              복습 홈
            </Link>
          </nav>
        </div>
      </header>
      <main className="flex-1 break-keep">{children}</main>
    </div>
  );
}
