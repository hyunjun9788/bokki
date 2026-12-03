"use client";

import { useState } from "react";
import { dueLabel, INTERVAL_DAYS, rescheduleReview, type Study } from "@/features/review/study-store";

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

/** 다음 복습 일정. 알림은 보내지 않고 웹의 복습 목록에만 보인다(기획서 5.4). */
export function ScheduleCard({ study, today }: { study: Study; today: number }) {
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  const active = study.schedule?.status === "active";
  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-line bg-surface-2 p-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 className="text-[12px] font-semibold leading-4 tracking-[0.2px] text-ink">다음 복습 예정</h2>
          <p className="text-[12px] leading-[18px] tracking-[0.1px] text-muted">
            {INTERVAL_DAYS.join("·")}일 간격 · {active ? `${dueLabel(study, today)} 복습 목록에 표시` : "일정 끝"}
          </p>
        </div>
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className={`shrink-0 rounded-xl border border-line bg-white px-2 py-2 text-[11px] font-medium leading-[14px] text-ink hover:bg-surface ${focusRing}`}
        >
          주기 변경
        </button>
      </div>
      {open && (
        <div role="group" aria-label="다음 복습일 고르기" className="flex gap-1">
          {INTERVAL_DAYS.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => {
                const ok = rescheduleReview(study.id, d);
                setFailed(!ok);
                if (ok) setOpen(false);
              }}
              className={`flex-1 rounded-xl border border-line bg-white py-2 text-[12px] font-semibold leading-4 text-ink hover:bg-brand-50 ${focusRing}`}
            >
              {d}일 뒤
            </button>
          ))}
        </div>
      )}
      {failed && (
        <p role="alert" className="text-[12px] leading-[18px] text-bad-fg">
          일정을 바꾸지 못했어요. 잠시 뒤 다시 시도해 주세요.
        </p>
      )}
    </section>
  );
}
