import type { Metadata } from "next";
import Link from "next/link";
import { AppNav } from "@/components/app/AppNav";
import { Icon } from "@/components/landing/ui";

// 로그인 전 단계의 서비스 화면은 검색에 노출하지 않는다.
export const metadata: Metadata = {
  title: { default: "보끼와 복기", template: "%s · 보끼와 복기" },
  robots: { index: false, follow: false },
};

export default function AppLayout({ children }: LayoutProps<"/app">) {
  return (
    <div className="grid min-h-dvh grid-cols-1 bg-surface lg:grid-cols-[220px_1fr]">
      <aside className="flex flex-col gap-3 border-b border-line bg-white px-4 py-3 lg:gap-6 lg:border-b-0 lg:border-r lg:py-5">
        <Link href="/app" className="flex items-center gap-2 px-1">
          <span className="flex size-7 items-center justify-center rounded-md bg-brand">
            <Icon name="header-logo" />
          </span>
          <span className="text-base font-semibold leading-[22px] text-ink">보끼와 복기</span>
        </Link>
        <AppNav />
      </aside>
      <main className="min-w-0 break-keep">{children}</main>
    </div>
  );
}
