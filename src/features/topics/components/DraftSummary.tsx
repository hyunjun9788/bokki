"use client";

import Link from "next/link";
import { useMemo, useSyncExternalStore } from "react";
import {
  getServerTopicDraftSnapshot,
  getTopicDraftSnapshot,
  parseTopicDraft,
  subscribeTopicDraft,
} from "@/features/topics/topic-draft";

/** 저장된 주제 초안을 읽어 보여준다. 질문 선택 화면 상단의 '복습 주제' 카드. */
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
  // 교재를 알 수 없는 '자료 없이 시작' 모드에서만, 교재 기준이 아님을 한 번 알린다.
  const hint = isMaterial ? null : "특정 교재가 아닌 일반적인 개념을 기준으로 피드백해요.";
  const extras = [
    draft.purpose && `학습 목적 ${draft.purpose}`,
    draft.scope && `범위 ${draft.scope}`,
    isMaterial && `참고 자료 ${draft.materialText.length.toLocaleString()}자 등록됨`,
  ].filter(Boolean);

  return (
    <section
      aria-label="복습 주제"
      className="flex flex-col gap-2 rounded-2xl border border-line bg-white px-[17px] py-[17px] md:px-[25px]"
    >
      <div className="flex items-start justify-between gap-3 md:items-center">
        <div className="flex min-w-0 flex-col gap-1 md:flex-row md:flex-wrap md:items-center md:gap-2">
          <h2 className="text-[16px] font-semibold leading-[22px] text-ink">{draft.title}</h2>
          {draft.tags.length > 0 && (
            <>
              <ul aria-label="주제 태그" className="hidden flex-wrap gap-1 md:flex">
                {draft.tags.map((t) => (
                  <li
                    key={t}
                    className="rounded-full bg-surface-2 px-2 py-1 text-[11px] font-medium leading-[14px] tracking-[0.3px] text-muted"
                  >
                    #{t}
                  </li>
                ))}
              </ul>
              <p className="text-[12px] leading-[18px] tracking-[0.1px] text-muted md:hidden">
                {draft.tags.map((t) => `#${t}`).join(" ")}
              </p>
            </>
          )}
          {hint && <p className="text-[12px] leading-[18px] tracking-[0.1px] text-muted md:hidden">{hint}</p>}
        </div>

        <div className="flex shrink-0 items-center gap-2 md:max-w-[60%]">
          <span className="rounded-full bg-brand-50 px-2 py-1 text-[11px] font-medium leading-4 text-brand-900">
            {isMaterial ? "내 자료 기반" : "AI 지식 기반"}
          </span>
          {hint && <p className="hidden text-[12px] leading-[18px] tracking-[0.1px] text-muted md:block">{hint}</p>}
        </div>
      </div>

      {extras.length > 0 && <p className="text-[12px] leading-[18px] tracking-[0.1px] text-muted">{extras.join(" · ")}</p>}
    </section>
  );
}
