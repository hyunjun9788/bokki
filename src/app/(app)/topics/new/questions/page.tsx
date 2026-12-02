import type { Metadata } from "next";
import Image from "next/image";
import { DraftSummary } from "@/features/topics/components/DraftSummary";
import { QuestionPicker } from "@/features/questions/components/QuestionPicker";
import { FlowSteps } from "@/shared/ui/FlowSteps";

export const metadata: Metadata = { title: "질문 고르기" };

export default function QuestionsPage() {
  return (
    <>
      {/* 모바일은 하단 고정 버튼이 내용을 가리지 않도록 아래를 비운다. */}
      <div className="mx-auto flex w-full max-w-[768px] flex-col gap-6 px-4 pb-28 pt-8 md:px-6 md:pb-16 md:pt-12">
        <header className="flex items-center justify-between gap-4">
          <div className="flex min-w-0 flex-col gap-1">
            <FlowSteps current={1} className="mb-2" />
            <h1 className="text-[22px] font-semibold leading-7 tracking-[-0.15px] text-ink md:text-[28px] md:leading-9 md:tracking-[-0.25px]">
              어떤 질문으로 복습할까요?
            </h1>
            <p className="text-[12px] leading-[18px] tracking-[0.1px] text-muted md:text-[14px] md:leading-5 md:tracking-normal">
              추천 질문을 선택하거나 나만의 질문을 만들어 보세요.
            </p>
          </div>
          <Image
            src="/landing/character-notebook.png"
            alt=""
            width={384}
            height={420}
            className="h-20 w-[73px] shrink-0 object-contain md:h-24 md:w-[88px]"
          />
        </header>
        <DraftSummary />
        <QuestionPicker />
      </div>
    </>
  );
}
