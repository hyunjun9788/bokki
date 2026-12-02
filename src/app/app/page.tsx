import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "복습 홈" };

/**
 * 복습 홈 — 자리만 잡아 둔 화면.
 * TODO(feat/review): 오늘의 복습, 최근 주제, 검토할 항목을 DB 에서 불러와 보여준다.
 */
export default function AppHome() {
  return (
    <div className="mx-auto flex w-full max-w-[640px] flex-col items-start gap-4 px-4 py-12">
      <h1 className="text-[24px] font-semibold leading-8 tracking-[-0.25px] text-ink">복습 홈</h1>
      <p className="text-[14px] leading-5 text-muted">
        오늘의 복습과 최근 주제는 아직 준비 중이에요. 먼저 새 학습을 시작해 보세요.
      </p>
      <Link
        href="/app/new"
        className="rounded-full bg-brand px-6 py-2.5 text-[14px] font-semibold leading-5 tracking-[0.1px] text-white shadow-md hover:bg-brand-900"
      >
        새 학습 시작
      </Link>
    </div>
  );
}
