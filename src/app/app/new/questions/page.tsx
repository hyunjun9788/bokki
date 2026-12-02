import type { Metadata } from "next";
import Link from "next/link";
import { DraftSummary } from "@/components/app/DraftSummary";

export const metadata: Metadata = { title: "질문 고르기" };

/** 질문 선택 단계 — 자리만 잡아 둔 화면. TODO(feat/question): 질문 제안·수정·직접 작성·질문 없이 시작. */
export default function QuestionsPage() {
  return (
    <div className="mx-auto flex w-full max-w-[720px] flex-col gap-6 px-4 py-8 md:py-12">
      <header className="flex flex-col gap-1">
        <p className="text-[11px] font-medium leading-4 text-brand">시작 · 2 질문 · 설명 · 확인 · 복습</p>
        <h1 className="text-[24px] font-semibold leading-8 tracking-[-0.25px] text-ink md:text-[28px] md:leading-9">
          어떤 질문으로 시작할까요?
        </h1>
        <p className="text-[14px] leading-5 text-muted">질문을 고르는 화면은 아직 준비 중이에요.</p>
      </header>
      <DraftSummary />
      <div>
        <Link href="/app/new" className="text-[13px] font-semibold leading-5 text-brand hover:underline">
          ← 주제 다시 입력하기
        </Link>
      </div>
    </div>
  );
}
