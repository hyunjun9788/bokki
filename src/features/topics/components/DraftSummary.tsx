"use client";

import Link from "next/link";
import { useMemo, useSyncExternalStore } from "react";
import {
  getServerTopicDraftSnapshot,
  getTopicDraftSnapshot,
  parseTopicDraft,
  subscribeTopicDraft,
} from "@/features/topics/topic-draft";

/** 저장된 주제 초안을 읽어 보여준다. TODO(feat/question): 질문 제안·선택 화면이 이 자리를 대체한다. */
export function DraftSummary() {
  const raw = useSyncExternalStore(subscribeTopicDraft, getTopicDraftSnapshot, getServerTopicDraftSnapshot);
  const draft = useMemo(() => parseTopicDraft(raw), [raw]);

  if (!draft) {
    return (
      <div className="flex flex-col items-start gap-3 rounded-2xl border border-line bg-white p-5">
        <p className="text-[14px] leading-5 text-muted">아직 입력한 주제가 없어요. 먼저 주제를 정해 주세요.</p>
        <Link
          href="/topics/new"
          className="rounded-full bg-brand px-5 py-2 text-[13px] font-semibold leading-5 text-white hover:bg-brand-900"
        >
          새 학습 시작
        </Link>
      </div>
    );
  }

  const isMaterial = draft.mode === "material";
  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-5">
      <div className="flex items-start justify-between gap-2">
        <h2 className="text-[18px] font-semibold leading-7 text-ink">{draft.title}</h2>
        <span className="shrink-0 rounded-md bg-brand-50 px-2 py-1 text-[11px] font-medium leading-4 text-brand-900">
          {isMaterial ? "근거: 내 자료" : "근거: AI 일반 지식"}
        </span>
      </div>
      <dl className="grid gap-2 text-[13px] leading-5">
        {draft.tags.length > 0 && (
          <div className="flex gap-2">
            <dt className="w-16 shrink-0 text-muted">태그</dt>
            <dd className="flex flex-wrap gap-1">
              {draft.tags.map((t) => (
                <span key={t} className="rounded-full bg-brand-50 px-2 py-0.5 text-[12px] font-medium leading-4 text-brand-900">
                  {t}
                </span>
              ))}
            </dd>
          </div>
        )}
        {draft.purpose && (
          <div className="flex gap-2">
            <dt className="w-16 shrink-0 text-muted">학습 목적</dt>
            <dd className="text-ink">{draft.purpose}</dd>
          </div>
        )}
        {draft.scope && (
          <div className="flex gap-2">
            <dt className="w-16 shrink-0 text-muted">범위</dt>
            <dd className="text-ink">{draft.scope}</dd>
          </div>
        )}
        {isMaterial && (
          <div className="flex gap-2">
            <dt className="w-16 shrink-0 text-muted">참고 자료</dt>
            <dd className="text-ink">{draft.materialText.length.toLocaleString()}자 등록됨</dd>
          </div>
        )}
      </dl>
      {!isMaterial && (
        <p className="rounded-xl bg-surface px-3 py-2 text-[12px] leading-[18px] text-muted">
          교재 기준 평가가 아니에요. 확인이 필요한 항목으로 제안해 드려요.
        </p>
      )}
    </div>
  );
}
