"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { FeedbackView } from "./FeedbackView";

function Inner() {
  return <FeedbackView studyId={useSearchParams().get("study")} />;
}

/** ?study=<id> 를 읽는 클라이언트 컴포넌트는 Suspense 로 감싼다(Next 문서). */
export function FeedbackLoader() {
  return (
    <Suspense fallback={<p className="px-4 py-8 text-[14px] leading-5 text-muted">불러오는 중이에요…</p>}>
      <Inner />
    </Suspense>
  );
}
