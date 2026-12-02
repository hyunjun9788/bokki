"use client";

import Link from "next/link";
import { useMemo, useSyncExternalStore } from "react";
import {
  getQuestionDraftSnapshot,
  getServerQuestionDraftSnapshot,
  parseQuestionDraft,
  subscribeQuestionDraft,
} from "@/lib/question-draft";

/** 고른 질문을 보여준다. TODO(feat/excalidraw-editor): 작성 화면(글 + 그림판)이 이 자리를 대체한다. */
export function QuestionSummary() {
  const raw = useSyncExternalStore(subscribeQuestionDraft, getQuestionDraftSnapshot, getServerQuestionDraftSnapshot);
  const q = useMemo(() => parseQuestionDraft(raw), [raw]);

  if (!q) {
    return (
      <div className="flex flex-col items-start gap-3 rounded-2xl border border-line bg-white p-5">
        <p className="text-[14px] leading-5 text-muted">아직 고른 질문이 없어요. 먼저 질문을 골라 주세요.</p>
        <Link
          href="/app/new/questions"
          className="rounded-full bg-brand px-5 py-2 text-[13px] font-semibold leading-5 text-white hover:bg-brand-900"
        >
          질문 고르러 가기
        </Link>
      </div>
    );
  }

  const label =
    q.source === "none"
      ? "질문 없이 자유 설명"
      : q.source === "user"
        ? "내가 쓴 질문"
        : q.source === "ai_material"
          ? "근거: 내 자료"
          : "근거: AI 일반 지식";

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-[14px] font-semibold leading-5 text-muted">고른 질문</h2>
        <span className="rounded-md bg-brand-50 px-2 py-0.5 text-[11px] font-medium leading-4 text-brand-900">{label}</span>
      </div>
      <p className="text-[16px] font-semibold leading-6 text-ink">{q.text || "질문 없이 자유롭게 설명해요."}</p>
      {q.edited && <p className="text-[11px] leading-4 text-muted">AI가 제안한 질문을 내가 고쳤어요.</p>}
      <p className="rounded-xl bg-surface px-3 py-2 text-[12px] leading-[18px] text-muted">
        글과 그림으로 설명하는 작성 화면은 아직 준비 중이에요.
      </p>
    </div>
  );
}
