"use client";

import { useState } from "react";
import { updateReviewItem, type ReviewItem, type ReviewStatus } from "@/features/evaluation/evaluation-store";

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

export const STATUS_LABEL: Record<ReviewStatus, string> = {
  pending: "검토 대기",
  accepted: "수용함",
  edited: "수정함",
  deferred: "보류",
  deleted: "삭제됨",
};

const KIND_LABEL = { gap: "보완할 부분", check: "확인이 필요한 부분" } as const;
const SHORT_LABEL = { gap: "보완 제안", check: "확인 필요" } as const;

const act = "border px-2 py-2 text-[12px] font-semibold leading-4";

/**
 * 검토 항목 한 개. AI 제안은 확정된 오개념이 아니라서 사용자가 수용·수정·보류·삭제한다(기획서 5.4).
 * 항목마다 근거 유형(내 자료 / AI 일반 지식)과 자료 원문 발췌(있을 때)를 함께 보여 준다.
 */
export function ReviewItemCard({ item, studyTitle }: { item: ReviewItem; studyTitle?: string }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(item.text);
  const [failed, setFailed] = useState(false);

  const set = (status: ReviewStatus, text?: string) => setFailed(!updateReviewItem(item.id, { status, text }));
  const isMaterial = item.basis === "material";

  return (
    <li className="flex flex-col gap-2.5 rounded-2xl border border-line bg-white p-4 md:gap-4 md:p-6">
      <div className="flex flex-wrap items-center gap-1.5">
        {/* 주제가 섞이는 모아 보기(studyTitle 있음)에서는 항목마다 종류와 근거 유형을 보여 준다. 피드백 화면은 구역 제목과 상단 요약이 대신한다. */}
        {studyTitle ? (
          <>
            <span className="rounded-full bg-brand-50 px-2 py-1 text-[11px] font-medium leading-4 text-brand-900">{KIND_LABEL[item.kind]}</span>
            <span className={`rounded-full px-2 py-1 text-[11px] font-medium leading-4 ${isMaterial ? "border border-line bg-white text-brand" : "bg-chip text-muted"}`}>
              {isMaterial ? "근거: 내 자료" : "근거: AI 일반 지식"}
            </span>
          </>
        ) : (
          !item.needsTextbookCheck && (
            <span className={`rounded-full px-2 py-1 text-[11px] font-medium leading-4 ${item.kind === "gap" ? "bg-warn-bg text-warn-fg" : "bg-brand-50 text-brand-900"}`}>
              {SHORT_LABEL[item.kind]}
            </span>
          )
        )}
        {item.needsTextbookCheck && <span className="rounded-full bg-warn-bg px-2 py-1 text-[11px] font-medium leading-4 text-warn-fg">교재 확인 필요</span>}
        <span className="ml-auto text-[11px] font-medium leading-4 text-muted">{STATUS_LABEL[item.status]}</span>
      </div>

      {studyTitle && <p className="text-[12px] leading-[18px] text-muted">주제 · {studyTitle}</p>}

      {editing ? (
        <div className="flex flex-col gap-2">
          <label className="sr-only" htmlFor={`edit-${item.id}`}>
            항목 내용 수정
          </label>
          <textarea
            id={`edit-${item.id}`}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            maxLength={300}
            rows={3}
            className="w-full resize-y rounded-xl border border-line bg-white px-3 py-2 text-[14px] leading-5 text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/30"
          />
          <div className="flex gap-2">
            <button
              type="button"
              disabled={!draft.trim()}
              onClick={() => {
                set("edited", draft);
                setEditing(false);
              }}
              className={`${act} rounded-full border-brand bg-brand px-4 text-white hover:bg-brand-900 disabled:opacity-40 ${focusRing}`}
            >
              수정 저장
            </button>
            <button
              type="button"
              onClick={() => {
                setDraft(item.text);
                setEditing(false);
              }}
              className={`${act} rounded-xl border-line bg-white text-muted hover:bg-surface-2 ${focusRing}`}
            >
              취소
            </button>
          </div>
        </div>
      ) : (
        <p className="text-[14px] leading-[22.75px] text-ink md:text-[16px] md:leading-[26px]">{item.text}</p>
      )}

      {item.evidenceExcerpt && (
        <blockquote className="rounded-xl bg-surface px-3 py-2 text-[12px] leading-[18px] text-ink">
          <span className="mb-0.5 block text-[11px] font-medium leading-4 text-muted">자료 원문</span>
          {item.evidenceExcerpt}
        </blockquote>
      )}

      {!editing && (
        <div className="flex items-center justify-between gap-2 border-t border-line pt-2" role="group" aria-label="이 항목 처리">
          <button type="button" onClick={() => set("deleted")} className={`rounded-xl px-1 py-2 text-[12px] font-semibold leading-4 text-[#dc2626] hover:bg-bad-bg md:px-2 ${focusRing}`}>
            삭제
          </button>
          <div className="flex items-center gap-1">
            <button type="button" aria-pressed={item.status === "deferred"} onClick={() => set("deferred")} className={`${act} ${focusRing} rounded-xl ${item.status === "deferred" ? "border-ink bg-ink text-white" : "border-line bg-white text-muted hover:bg-surface-2"}`}>
              보류
            </button>
            <button type="button" onClick={() => setEditing(true)} className={`${act} rounded-xl border-line bg-white text-muted hover:bg-surface-2 ${focusRing}`}>
              수정
            </button>
            <button type="button" aria-pressed={item.status === "accepted"} onClick={() => set("accepted")} className={`${act} ${focusRing} rounded-full border-brand bg-brand px-4 text-white hover:bg-brand-900`}>
              {item.status === "accepted" ? "✓ 수용" : "수용"}
            </button>
          </div>
        </div>
      )}
      {failed && (
        <p role="alert" className="text-[12px] leading-[18px] text-bad-fg">
          저장하지 못했어요. 잠시 뒤 다시 시도해 주세요.
        </p>
      )}
    </li>
  );
}
