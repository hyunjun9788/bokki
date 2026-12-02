import type { Metadata } from "next";
import { DraftSummary } from "@/features/topics/components/DraftSummary";
import { QuestionPicker } from "@/features/questions/components/QuestionPicker";

export const metadata: Metadata = { title: "질문 고르기" };

export default function QuestionsPage() {
  return (
    <div className="mx-auto flex w-full max-w-[720px] flex-col gap-6 px-4 py-8 md:py-12">
      <header className="flex flex-col gap-1">
        <p className="text-[11px] font-medium leading-4 text-brand">시작 · 2 질문 · 설명 · 확인 · 복습</p>
        <h1 className="text-[24px] font-semibold leading-8 tracking-[-0.25px] text-ink md:text-[28px] md:leading-9">
          어떤 질문으로 시작할까요?
        </h1>
        <p className="text-[14px] leading-5 text-muted">
          제안을 고르거나 고쳐 쓰고, 직접 질문을 쓰거나 질문 없이 시작할 수 있어요.
        </p>
      </header>
      <DraftSummary />
      <QuestionPicker />
    </div>
  );
}
