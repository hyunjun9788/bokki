import type { Metadata } from "next";
import { AppBottomNav } from "@/components/app/AppBottomNav";
import { AppTopNav } from "@/components/app/AppTopNav";

// 로그인 전 단계의 서비스 화면은 검색에 노출하지 않는다.
export const metadata: Metadata = {
  title: { default: "보끼와 복기", template: "%s · 보끼와 복기" },
  robots: { index: false, follow: false },
};

export default function AppLayout({ children }: LayoutProps<"/app">) {
  return (
    <div className="min-h-dvh bg-surface">
      <AppTopNav />
      <main className="min-w-0 break-keep">{children}</main>
      <AppBottomNav />
    </div>
  );
}
