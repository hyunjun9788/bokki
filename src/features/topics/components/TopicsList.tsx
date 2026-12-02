"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState, useSyncExternalStore, type MouseEvent } from "react";
import {
  agoLabel,
  attemptFormat,
  daysUntilDue,
  deleteStudy,
  dueLabel,
  getServerStudiesSnapshot,
  getServerTodaySnapshot,
  getStudiesSnapshot,
  getTodaySnapshot,
  INTERVAL_DAYS,
  isDue,
  lastAttempt,
  parseStudies,
  rescheduleReview,
  subscribeStudies,
  subscribeToday,
  type Study,
} from "@/features/review/study-store";
import { AppIcon } from "@/shared/ui/icons";

/**
 * 내 학습 주제 목록. Figma "내 학습 (PC / 모바일)" 시안 기준.
 * 데이터는 저장된 학습(localStorage)으로 그리고, 시안에 있어도 아직 없는 기능(파일 첨부, AI 평가 결과)은 지어내지 않는다.
 */

const card = "rounded-2xl border border-line bg-white";
const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";
const textBtn = `py-1 text-[12px] font-semibold leading-4 tracking-[0.2px] text-muted hover:text-ink ${focusRing}`;

type Filter = "all" | "material" | "general" | "pending";

const FILTERS: { id: Filter; label: string; disabled?: boolean }[] = [
  { id: "all", label: "전체" },
  { id: "material", label: "내 자료 있음" },
  { id: "general", label: "자료 없이 시작" },
  { id: "pending", label: "검토 대기 있음", disabled: true },
];

const FORMAT_LABEL = { both: "글 + 그림 복습", drawing: "그림 중심 복습", text: "글 중심 복습", empty: "" } as const;

/** '다음 복습' 표시. PC 는 알약, 모바일은 글자만. 3일 안이면 강조하고, 일정이 끝났으면 완료로 보여준다. */
function NextReview({ study, today }: { study: Study; today: number }) {
  const s = study.schedule;
  if (!s || s.status !== "active") {
    return (
      <span className="shrink-0 rounded-full bg-ok-bg px-2 py-1 text-[11px] font-medium leading-4 text-ok-fg">1·3·7일 완료</span>
    );
  }
  const soon = daysUntilDue(s, today) <= 3;
  return (
    <span
      className={`shrink-0 text-[11px] font-medium leading-4 tabular-nums md:rounded-full md:border md:border-line md:bg-surface md:px-[9px] md:py-[5px] ${
        soon ? "text-brand" : "text-muted"
      }`}
    >
      다음 복습 {dueLabel(study, today)}
    </span>
  );
}

function TopicCard({ study, today, onResult }: { study: Study; today: number; onResult: (ok: boolean) => void }) {
  const [showMaterial, setShowMaterial] = useState(false);
  const isMaterial = study.mode === "material";
  const last = lastAttempt(study);
  const format = FORMAT_LABEL[attemptFormat(last)];
  const subject = study.scope || study.purpose;
  const due = isDue(study, today);

  const description = isMaterial
    ? [`내 자료 텍스트 ${study.materialText.length.toLocaleString()}자`, format].filter(Boolean).join(" · ")
    : ["자료 없이 시작", format ? `${format} (교재와 함께 확인 권장)` : "교재와 함께 확인 권장"].join(" · ");
  const tries = `시도 ${study.attempts.length}회${last ? ` · 최근 ${agoLabel(last.completedAt, today)}` : ""}`;

  function pickInterval(e: MouseEvent<HTMLButtonElement>, days: number) {
    e.currentTarget.closest("details")?.removeAttribute("open");
    onResult(rescheduleReview(study.id, days));
  }

  function remove(e: MouseEvent<HTMLButtonElement>) {
    e.currentTarget.closest("details")?.removeAttribute("open");
    if (window.confirm(`‘${study.title}’을(를) 삭제할까요? 쓴 글과 그림이 이 기기에서 지워져요.`)) {
      onResult(deleteStudy(study.id));
    }
  }

  return (
    <li>
      <article className={`${card} flex h-full flex-col gap-2 p-4 transition-colors hover:border-brand md:gap-[18px] md:p-6`}>
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 flex-wrap items-center gap-1">
              <span
                className={`rounded-full px-2 py-1 text-[11px] font-medium leading-4 ${
                  isMaterial ? "bg-brand-50 text-brand-900" : "bg-track text-muted"
                }`}
              >
                {isMaterial ? "근거: 내 자료" : "근거: AI 일반 지식"}
              </span>
              {subject && <span className="hidden truncate text-[11px] font-medium leading-4 text-muted md:inline">{subject}</span>}
            </div>
            <NextReview study={study} today={today} />
          </div>

          <div className="flex flex-col gap-1">
            <h2 className="text-[16px] font-semibold leading-[22px] text-ink md:text-[18px] md:leading-6">{study.title}</h2>
            <p className="hidden text-[12px] leading-[18px] tracking-[0.1px] text-muted md:block">{description}</p>
            <p className="text-[12px] leading-[18px] tracking-[0.1px] text-muted md:hidden">
              {description} · {tries} · 아직 AI 평가 없음
            </p>
          </div>

          <div className="hidden flex-wrap items-center gap-1 pt-1 md:flex">
            <span className="rounded-full bg-surface-2 px-2 py-1 text-[11px] font-medium leading-[14px] tracking-[0.3px] text-ink tabular-nums">
              {tries}
            </span>
            {/* TODO: DB 의 evaluations 가 연결되면 '잘 설명 N · 보완 N' 칩으로 바꾼다. 평가가 없는 주제에 평가 결과를 지어내지 않는다. */}
            <span className="rounded-full bg-chip px-2 py-1 text-[11px] font-medium leading-[14px] tracking-[0.3px] text-muted">
              아직 AI 평가 없음
            </span>
            {study.draft && (
              <span className="rounded-full bg-warn-bg px-2 py-1 text-[11px] font-medium leading-[14px] tracking-[0.3px] text-warn-fg">
                작성 중인 복습이 있어요
              </span>
            )}
          </div>

          {isMaterial && showMaterial && (
            <p
              tabIndex={0}
              aria-label="내 자료 내용"
              className="max-h-48 overflow-y-auto whitespace-pre-wrap rounded-xl bg-surface px-3 py-2 text-[12px] leading-[18px] text-ink focus-visible:outline-2 focus-visible:outline-brand"
            >
              {study.materialText}
            </p>
          )}
        </div>

        <footer className="mt-auto flex items-center justify-between gap-2 border-t border-line pt-[5px] md:pt-[9px]">
          <div className="flex items-center gap-2">
            {isMaterial && (
              <>
                <button type="button" aria-expanded={showMaterial} onClick={() => setShowMaterial((v) => !v)} className={textBtn}>
                  {showMaterial ? "자료 닫기" : "자료 보기"}
                </button>
                <span aria-hidden className="text-[11px] font-medium leading-4 text-line">
                  |
                </span>
              </>
            )}
            <details className="relative">
              <summary className={`${textBtn} cursor-pointer list-none`}>주기 1·3·7일</summary>
              <div className="absolute bottom-full left-0 z-10 mb-1 flex w-36 flex-col rounded-xl border border-line bg-white p-1 shadow-md">
                {INTERVAL_DAYS.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={(e) => pickInterval(e, d)}
                    className="rounded-lg px-3 py-2 text-left text-[12px] font-semibold leading-4 text-ink hover:bg-surface-2"
                  >
                    {d === 1 ? "내일 복습" : `${d}일 뒤 복습`}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={remove}
                  className="mt-1 rounded-lg border-t border-line px-3 py-2 text-left text-[12px] font-semibold leading-4 text-bad-fg hover:bg-bad-bg"
                >
                  주제 삭제
                </button>
              </div>
            </details>
          </div>

          <Link
            href={`/review?study=${study.id}`}
            className={`inline-flex shrink-0 items-center gap-1 rounded-full border border-brand px-4 py-1 text-[12px] font-semibold leading-4 tracking-[0.2px] ${focusRing} ${
              due ? "bg-brand text-white hover:bg-brand-900" : "bg-white text-brand hover:bg-brand-50"
            }`}
          >
            <span className="[&>svg]:size-3.5 md:[&>svg]:size-4">
              <AppIcon name="eyeOff" size={16} />
            </span>
            가리고 다시 설명
          </Link>
        </footer>
      </article>
    </li>
  );
}

/** 내 학습 주제 전체 목록. 자료 유무 필터와 검색을 제공한다. */
export function TopicsList() {
  const raw = useSyncExternalStore(subscribeStudies, getStudiesSnapshot, getServerStudiesSnapshot);
  const today = useSyncExternalStore(subscribeToday, getTodaySnapshot, getServerTodaySnapshot);
  const studies = useMemo(() => parseStudies(raw), [raw]);
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");

  // 서버에서는 오늘 값이 0 이다. 브라우저에서 저장된 학습을 읽기 전에 '비어 있음'이 번쩍이지 않게 한다.
  const ready = today !== 0;

  const counts = {
    all: studies.length,
    material: studies.filter((s) => s.mode === "material").length,
    general: studies.filter((s) => s.mode === "general").length,
    // TODO: AI 확인 기능이 연결돼 검토 대기 항목이 생기면 계산한다.
    pending: 0,
  } satisfies Record<Filter, number>;

  const q = query.trim().toLowerCase();
  const shown = studies
    .filter((s) => filter === "all" || (filter !== "pending" && s.mode === filter))
    .filter(
      (s) => !q || [s.title, s.purpose, s.scope, s.question.text, s.materialText].some((t) => t.toLowerCase().includes(q)),
    );

  return (
    <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-6 px-4 py-6 md:gap-8 md:px-8 md:py-8 xl:px-[88px]">
      <section
        aria-label="내 학습 요약"
        className={`${card} flex flex-col gap-2 p-4 md:flex-row md:items-center md:justify-between md:gap-6 md:p-6`}
      >
        <div className="flex items-center gap-6">
          <Image
            src="/landing/character-notebook.png"
            alt="공책과 연필을 들고 서 있는 보끼 캐릭터"
            width={64}
            height={70}
            className="hidden h-auto w-16 shrink-0 md:block"
          />
          <div className="flex flex-col gap-2 md:gap-1">
            <div className="flex items-center justify-between gap-2 md:flex-wrap md:justify-start">
              <h1 className="text-[22px] font-semibold leading-7 tracking-[-0.15px] text-ink md:text-[28px] md:leading-9 md:tracking-[-0.25px]">
                내 학습 주제
              </h1>
              <span className="inline-flex items-center gap-1 rounded-full border border-line bg-surface px-[9px] py-[5px] text-[11px] font-medium leading-4 text-muted">
                <span className="[&>svg]:size-3 md:[&>svg]:size-3.5">
                  <AppIcon name="lock" size={14} />
                </span>
                <span className="md:hidden">기본 비공개</span>
                <span className="hidden md:inline">모든 자료 · 노트 기본 비공개</span>
              </span>
            </div>
            <p className="text-[12px] leading-[18px] tracking-[0.1px] text-muted md:text-[14px] md:leading-5 md:tracking-normal">
              <span className="md:hidden">내 자료로 시작한 주제와 자료 없이 시작한 주제를 구분해 관리해요.</span>
              <span className="hidden md:inline">
                내 자료가 연결된 주제와 자료 없이 시작한 주제를 구분해 관리하고, 복습 주기(1·3·7일)를 조정할 수 있어요.
              </span>
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1 pt-1 md:flex md:shrink-0 md:gap-2 md:pt-0">
          <Link
            href="/topics/new?mode=material"
            className={`inline-flex items-center justify-center gap-1 rounded-full bg-brand px-4 py-[9px] text-[12px] font-semibold leading-4 tracking-[0.2px] text-white hover:bg-brand-900 md:py-2 ${focusRing}`}
          >
            <span className="hidden md:block">
              <AppIcon name="upload" size={16} />
            </span>
            내 자료로 시작
          </Link>
          <Link
            href="/topics/new?mode=general"
            className={`inline-flex items-center justify-center gap-1 rounded-full border border-brand bg-white px-4 py-2 text-[12px] font-semibold leading-4 tracking-[0.2px] text-brand hover:bg-brand-50 ${focusRing}`}
          >
            <span className="hidden md:block">
              <AppIcon name="edit" size={16} />
            </span>
            주제만 입력
          </Link>
        </div>
      </section>

      <section aria-label="주제 검색 및 필터" className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <div role="group" aria-label="자료 기준으로 거르기" className="order-2 flex flex-wrap items-center gap-1 md:order-none">
          {FILTERS.map((f) => {
            const active = filter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                aria-pressed={active}
                disabled={f.disabled}
                title={f.disabled ? "AI 확인 기능이 준비되면 쓸 수 있어요" : undefined}
                onClick={() => setFilter(f.id)}
                className={`rounded-full border px-2.5 py-2 text-[11px] font-medium leading-4 tracking-[0.3px] tabular-nums disabled:cursor-not-allowed disabled:opacity-50 md:px-4 md:text-[12px] md:font-semibold md:tracking-[0.2px] ${
                  f.disabled ? "hidden md:inline-block" : ""
                } ${focusRing} ${
                  active ? "border-brand bg-brand text-white" : "border-line bg-white text-muted hover:bg-surface-2"
                }`}
              >
                {f.label} ({counts[f.id]})
              </button>
            );
          })}
        </div>

        <div className="relative order-1 w-full md:order-none md:w-72">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted">
            <AppIcon name="search" size={16} />
          </span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="주제, 과목, 자료 내용 검색"
            aria-label="주제, 과목, 자료 내용 검색"
            className="w-full rounded-xl border border-line bg-white py-1 pl-9 pr-3 text-[14px] leading-5 text-ink placeholder:text-muted focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/30"
          />
        </div>
      </section>

      {error && (
        <p role="alert" className="rounded-xl bg-bad-bg px-4 py-2 text-[12px] leading-[18px] text-bad-fg">
          {error}
        </p>
      )}

      {!ready ? (
        <p role="status" className="px-1 py-8 text-center text-[13px] leading-5 text-muted">
          저장된 학습을 불러오는 중이에요…
        </p>
      ) : studies.length === 0 ? (
        <section className={`${card} flex flex-col items-center gap-3 px-6 py-10 text-center`}>
          <h2 className="text-[16px] font-semibold leading-[22px] text-ink">아직 저장된 학습이 없어요</h2>
          <p className="max-w-[420px] text-[13px] leading-5 text-muted">
            강의 노트를 붙여 넣거나, 종이책으로 공부한 주제명만 입력해서 첫 설명을 시작해 보세요. 설명을 한 번 완료하면 이곳에 쌓여요.
          </p>
          <Link
            href="/topics/new"
            className={`inline-flex items-center gap-1.5 rounded-full bg-brand px-5 py-2.5 text-[13px] font-semibold leading-5 text-white hover:bg-brand-900 ${focusRing}`}
          >
            <AppIcon name="plus" size={16} />새 학습 시작
          </Link>
        </section>
      ) : shown.length === 0 ? (
        <p role="status" className="px-1 py-8 text-center text-[13px] leading-5 text-muted">
          이 조건에 맞는 주제가 없어요.
        </p>
      ) : (
        <ul aria-label="학습 주제 목록" className="grid grid-cols-1 items-stretch gap-2 md:grid-cols-2 md:gap-4">
          {shown.map((s) => (
            <TopicCard
              key={s.id}
              study={s}
              today={today}
              onResult={(ok) => setError(ok ? "" : "저장하지 못했어요. 잠시 뒤 다시 시도해 주세요.")}
            />
          ))}
        </ul>
      )}
    </div>
  );
}
