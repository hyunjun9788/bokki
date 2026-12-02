import type { Metadata } from "next";
import { Suspense } from "react";
import { TopicStartForm } from "@/features/topics/components/TopicStartForm";

export const metadata: Metadata = { title: "새 학습 시작" };

export default function NewTopicPage() {
  return (
    <div className="mx-auto flex w-full max-w-[720px] flex-col gap-6 px-4 py-8 md:py-12">
      <header className="flex flex-col gap-1">
        <p className="text-[11px] font-medium leading-4 text-brand">1 시작 · 질문 · 설명 · 확인 · 복습</p>
        <h1 className="text-[24px] font-semibold leading-8 tracking-[-0.25px] text-ink md:text-[28px] md:leading-9">
          무엇을 복습해 볼까요?
        </h1>
        <p className="text-[14px] leading-5 text-muted">
          주제를 적고, 가지고 있는 자료가 있는지 골라 주세요. 선택에 따라 확인하는 기준이 달라져요.
        </p>
      </header>
      {/* useSearchParams 를 쓰는 클라이언트 컴포넌트는 Suspense 로 감싼다(Next 문서). */}
      <Suspense fallback={<p className="text-[14px] leading-5 text-muted">입력 화면을 불러오는 중이에요…</p>}>
        <TopicStartForm />
      </Suspense>
    </div>
  );
}
