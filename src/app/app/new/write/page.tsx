import type { Metadata } from "next";
import Link from "next/link";
import { DraftSummary } from "@/components/app/DraftSummary";
import { QuestionSummary } from "@/components/app/QuestionSummary";

export const metadata: Metadata = { title: "설명하기" };

/** 설명(작성) 단계 — 자리만 잡아 둔 화면. TODO(feat/excalidraw-editor): 글 + Excalidraw + 자동 저장. */
export default function WritePage() {
  return (
    <div className="mx-auto flex w-full max-w-[720px] flex-col gap-6 px-4 py-8 md:py-12">
      <header className="flex flex-col gap-1">
        <p className="text-[11px] font-medium leading-4 text-brand">시작 · 질문 · 3 설명 · 확인 · 복습</p>
        <h1 className="text-[24px] font-semibold leading-8 tracking-[-0.25px] text-ink md:text-[28px] md:leading-9">
          기억나는 대로 설명해 보세요
        </h1>
      </header>
      <DraftSummary />
      <QuestionSummary />
      <div>
        <Link href="/app/new/questions" className="text-[13px] font-semibold leading-5 text-brand hover:underline">
          ← 질문 다시 고르기
        </Link>
      </div>
    </div>
  );
}
