import type { Metadata } from "next";
import { Suspense } from "react";
import { ReviewLoader } from "@/features/review/components/ReviewLoader";

export const metadata: Metadata = { title: "다시 설명하기" };

export default function ReviewPage() {
  // useSearchParams 를 쓰는 클라이언트 컴포넌트는 Suspense 로 감싼다(Next 문서).
  return (
    <Suspense fallback={<p className="px-4 py-8 text-[14px] leading-5 text-muted">복습 화면을 불러오는 중이에요…</p>}>
      <ReviewLoader />
    </Suspense>
  );
}
