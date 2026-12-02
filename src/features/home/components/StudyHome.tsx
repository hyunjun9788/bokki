"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState, useSyncExternalStore } from "react";
import {
  agoLabel,
  dueLabel,
  getServerStudiesSnapshot,
  getServerTodaySnapshot,
  getStudiesSnapshot,
  getTodaySnapshot,
  INTERVAL_DAYS,
  isDue,
  isUpcoming,
  lastAttempt,
  parseStudies,
  rescheduleReview,
  skipReview,
  subscribeStudies,
  subscribeToday,
  type Study,
} from "@/features/review/study-store";
import { AppIcon } from "@/shared/ui/icons";

const card = "rounded-2xl border border-line bg-white";
const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";
const chipQuiet = "rounded-full bg-chip px-2.5 py-1 text-[11px] font-medium leading-4 text-muted";
const ghostBtn = `rounded-lg px-3 py-2 text-[12px] font-semibold leading-4 text-muted hover:bg-surface-2 ${focusRing}`;
const pillBase = `inline-flex items-center justify-center rounded-full px-4 py-2.5 text-[12px] font-semibold leading-4 ${focusRing}`;

const basisLabel = (s: Study) => (s.mode === "material" ? "근거: 내 자료" : "근거: AI 일반 지식");

function Stat({ label, value, strong }: { label: string; value: number; strong?: boolean }) {
  return (
    <div className="flex min-w-[74px] flex-col gap-0.5 rounded-xl border border-line bg-surface px-3.5 py-2.5">
      <span className="text-[11px] leading-4 text-muted">{label}</span>
      <span className={`text-[18px] font-semibold leading-6 tabular-nums ${strong ? "text-brand" : "text-ink"}`}>{value}개</span>
    </div>
  );
}

function SectionTitle({ id, title, aside }: { id: string; title: string; aside?: React.ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-3">
      <h2 id={id} className="text-[18px] font-semibold leading-6 text-ink md:text-[22px] md:leading-7">
        {title}
      </h2>
      {aside && <div className="shrink-0 text-[11px] leading-4 text-muted md:text-[12px]">{aside}</div>}
    </div>
  );
}

function DueCard({ study, today, primary, onResult }: { study: Study; today: number; primary: boolean; onResult: (ok: boolean) => void }) {
  const last = lastAttempt(study);
  const step = study.schedule?.step ?? 0;
  return (
    <li className={`${card} flex flex-col gap-4 p-4 md:flex-row md:items-center md:justify-between md:px-5 md:py-4`}>
      <div className="flex min-w-0 flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="rounded-full bg-brand-50 px-2.5 py-1 text-[11px] font-medium leading-4 text-brand-900">{dueLabel(study, today)}</span>
          <span className={chipQuiet}>{basisLabel(study)}</span>
          {study.tags.map((t) => (
            <span key={t} className="rounded-full bg-brand-50 px-2.5 py-1 text-[11px] font-medium leading-4 text-brand-900">
              {t}
            </span>
          ))}
          <span className="text-[11px] leading-4 text-muted">{INTERVAL_DAYS[step]}일 간격 복습</span>
          {study.mode === "general" && (
            <span className="rounded-full bg-warn-bg px-2.5 py-1 text-[11px] font-medium leading-4 text-warn-fg">교재 확인 필요할 수 있음</span>
          )}
        </div>
        <h3 className="truncate text-[18px] font-semibold leading-6 text-ink">{study.title}</h3>
        <p className="text-[12px] leading-[18px] text-muted">
          {last ? `마지막 시도 ${agoLabel(last.completedAt, today)} · ` : ""}시도 {study.attempts.length}회
          {study.draft ? " · 작성 중인 복습이 있어요" : ""}
        </p>
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-1 md:flex-nowrap">
        <button type="button" title="이번 복습을 건너뛰고 다음 간격으로 넘어가요" onClick={() => onResult(skipReview(study.id))} className={ghostBtn}>
          건너뛰기
        </button>
        <details className="relative">
          <summary className={`${ghostBtn} cursor-pointer list-none`}>일정 바꾸기</summary>
          <div className="absolute right-0 z-10 mt-1 flex w-32 flex-col rounded-xl border border-line bg-white p-1 shadow-md">
            {INTERVAL_DAYS.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => onResult(rescheduleReview(study.id, d))}
                className="rounded-lg px-3 py-2 text-left text-[12px] font-semibold leading-4 text-ink hover:bg-surface-2"
              >
                {d === 1 ? "내일" : `${d}일 뒤`}
              </button>
            ))}
          </div>
        </details>
        <Link
          href={`/review?study=${study.id}`}
          className={`${pillBase} gap-1.5 border border-brand ${primary ? "bg-brand text-white hover:bg-brand-900" : "bg-white text-brand hover:bg-brand-50"}`}
        >
          <AppIcon name="eyeOff" size={16} />
          가리고 다시 설명
        </Link>
      </div>
    </li>
  );
}

/** 오늘의 복습: 요약과 복습 대기열. 내 학습·검토 대기는 각 메뉴의 전용 화면이다. 저장된 학습(localStorage)으로 그린다. */
export function StudyHome() {
  const raw = useSyncExternalStore(subscribeStudies, getStudiesSnapshot, getServerStudiesSnapshot);
  const today = useSyncExternalStore(subscribeToday, getTodaySnapshot, getServerTodaySnapshot);
  const studies = useMemo(() => parseStudies(raw), [raw]);
  const [error, setError] = useState("");

  const byDue = (a: Study, b: Study) => (a.schedule?.dueAt ?? 0) - (b.schedule?.dueAt ?? 0);
  const due = useMemo(() => studies.filter((s) => isDue(s, today)).sort(byDue), [studies, today]);
  const upcoming = useMemo(() => studies.filter((s) => isUpcoming(s, today)).sort(byDue), [studies, today]);

  const run = (ok: boolean) => setError(ok ? "" : "저장하지 못했어요. 잠시 뒤 다시 시도해 주세요.");

  const heading =
    studies.length === 0 ? "첫 학습을 시작해 볼까요?" : due.length > 0 ? `오늘 다시 꺼내 볼 주제 ${due.length}개` : "오늘은 복습할 주제가 없어요";

  return (
    <div className="mx-auto flex w-full max-w-[1152px] flex-col gap-8 px-4 py-6 md:gap-12 md:px-8 md:py-8">
      {/* 요약 */}
      <section className={`${card} flex flex-col gap-5 p-5 md:flex-row md:items-center md:justify-between md:px-6 md:py-6`}>
        <div className="flex items-center gap-6">
          <Image
            src="/landing/character-notebook.png"
            alt=""
            width={384}
            height={420}
            className="hidden h-24 w-[88px] shrink-0 object-contain md:block"
          />
          <div className="flex flex-col gap-1">
            <p className="text-[11px] font-medium leading-4 text-brand">1·3·7일 간격 복습 (초기 제안)</p>
            <h1 className="text-[26px] font-semibold leading-9 text-ink md:text-[28px]">{heading}</h1>
            <p className="mt-2 max-w-[560px] text-[14px] leading-5 text-muted">
              이전 답을 가린 상태에서 글이나 그림으로 다시 설명해 보세요.
              <br />
              복습 간격은 언제든 바꾸거나 건너뛸 수 있어요.
            </p>
          </div>
        </div>
        <div className="hidden gap-2 md:flex">
          <Stat label="오늘 복습" value={due.length} strong />
          <Stat label="검토 대기" value={0} />
          <Stat label="전체 주제" value={studies.length} />
        </div>
      </section>

      {error && (
        <p role="alert" className="rounded-xl bg-bad-bg px-4 py-2 text-[12px] leading-[18px] text-bad-fg">
          {error}
        </p>
      )}

      <div className="flex flex-col gap-8">
        {/* 오늘의 복습 대기열 */}
        <section id="today-review" aria-labelledby="today-title" className="flex scroll-mt-28 flex-col gap-4">
          <SectionTitle id="today-title" title="오늘의 복습 대기열" aside="이전 답 기본 가림" />
          {due.length === 0 ? (
            <p className={`${card} px-5 py-8 text-center text-[13px] leading-5 text-muted`}>
              {studies.length === 0
                ? "아직 완료한 학습이 없어요. 설명을 한 번 완료하면 1일 뒤 복습이 여기에 올라와요."
                : "오늘 복습할 주제가 없어요. 아래 ‘곧 예정’에서 앞으로의 일정을 볼 수 있어요."}
            </p>
          ) : (
            <ul className="flex flex-col gap-3">
              {due.map((s, i) => (
                <DueCard key={s.id} study={s} today={today} primary={i === 0} onResult={run} />
              ))}
            </ul>
          )}

          {upcoming.length > 0 && (
            <div className={`${card} flex flex-col gap-2 p-4`}>
              <h3 className="px-2 text-[13px] font-semibold leading-5 text-ink">곧 예정</h3>
              <ul className="flex flex-col gap-0.5">
                {upcoming.map((s) => (
                  <li key={s.id} className="flex items-center justify-between gap-3 rounded-lg px-2 py-2 text-[13px] leading-5 hover:bg-surface">
                    <span className="min-w-0 truncate font-medium text-ink">{s.title}</span>
                    <span className="flex shrink-0 items-center gap-3 text-muted">
                      {dueLabel(s, today)}
                      <Link href={`/review?study=${s.id}`} className={`text-[12px] font-semibold text-brand hover:underline ${focusRing}`}>
                        지금 복습
                      </Link>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
