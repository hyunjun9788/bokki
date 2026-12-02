"use client";

import Link from "next/link";
import { useMemo, useState, useSyncExternalStore, type MouseEvent } from "react";
import {
  folderIdsWithin,
  folderPath,
  folderTree,
  getFoldersSnapshot,
  getServerFoldersSnapshot,
  parseFolders,
  subscribeFolders,
  type Folder,
} from "@/features/folders/folder-store";
import {
  daysUntilDue,
  deleteStudy,
  dueLabel,
  getServerStudiesSnapshot,
  getServerTodaySnapshot,
  getStudiesSnapshot,
  getTodaySnapshot,
  attemptFormat,
  INTERVAL_DAYS,
  isDue,
  lastAttempt,
  moveStudy,
  parseStudies,
  rescheduleReview,
  subscribeStudies,
  subscribeToday,
  toggleFavorite,
  updateStudyTags,
  type Study,
} from "@/features/review/study-store";
import { FolderSidebar, type TopicView } from "@/features/topics/components/FolderSidebar";
import { TagInput } from "@/features/topics/components/TagInput";
import { collectTags, hasTag } from "@/features/topics/tags";
import { AppIcon } from "@/shared/ui/icons";

/**
 * 내 학습: 왼쪽 사이드바(보기·폴더·태그)와 오른쪽 학습 주제 카드 목록.
 * 데이터는 저장된 학습(localStorage)으로 그린다. 숫자 점수(이해도 %)는 만들지 않는다 — 대신 시도 횟수와 다음 복습을 보여준다.
 */

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";
const menuBtn = "rounded-lg px-3 py-2 text-left text-[12px] font-semibold leading-4 text-ink hover:bg-surface-2";

type ModeFilter = "all" | "material" | "general";
const MODE_FILTERS: { id: ModeFilter; label: string }[] = [
  { id: "all", label: "전체" },
  { id: "material", label: "내 자료 있음" },
  { id: "general", label: "자료 없이 시작" },
];

const monthDay = (ts: number) => new Date(ts).toLocaleDateString("ko-KR", { month: "long", day: "numeric" });

function TopicCard({
  study,
  today,
  folders,
  tagSuggestions,
  onResult,
}: {
  study: Study;
  today: number;
  folders: Folder[];
  tagSuggestions: string[];
  onResult: (ok: boolean) => void;
}) {
  const [showMaterial, setShowMaterial] = useState(false);
  const [editingTags, setEditingTags] = useState(false);
  const isMaterial = study.mode === "material";
  const last = lastAttempt(study);
  const due = isDue(study, today);
  const s = study.schedule;
  const next =
    !s || s.status !== "active" ? "1·3·7일 복습 완료" : `다음 복습 ${dueLabel(study, today)}`;
  const soon = !!s && s.status === "active" && daysUntilDue(s, today) <= 3;
  const basis = isMaterial ? "근거: 내 자료" : "근거: AI 일반 지식";
  const nextShort = !s || s.status !== "active" ? "복습 완료" : dueLabel(study, today);
  const format = { both: "글 + 그림", drawing: "그림 중심", text: "글 중심", empty: "" }[attemptFormat(last)];
  const validFolder = folders.some((f) => f.id === study.folderId) ? study.folderId : null;

  const closeMenu = (e: MouseEvent<HTMLElement>) => e.currentTarget.closest("details")?.removeAttribute("open");

  return (
    <li>
      <article className="relative flex flex-col gap-2 rounded-2xl border border-line bg-white p-4 transition-colors hover:border-brand md:p-6">
        <div className="flex items-start gap-2">
          <span className="flex size-6 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand md:size-7">
            <AppIcon name="doc" size={16} />
          </span>
          <h2 className="min-w-0 flex-1 break-words py-0.5 text-[16px] font-semibold leading-[22px] text-ink md:py-[3px]">
            <Link href={`/review?study=${study.id}`} title="가리고 다시 설명하기" className={`rounded after:absolute after:inset-0 after:rounded-2xl ${focusRing}`}>
              {study.title}
            </Link>
          </h2>
          <span className={`hidden shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium leading-4 md:inline-block ${isMaterial ? "border border-line bg-white text-brand" : "bg-chip text-muted"}`}>
            {basis}
          </span>
          <span className="shrink-0 rounded-full bg-brand-50 px-2 py-1 text-[11px] font-semibold leading-4 text-brand-900 md:hidden">{nextShort}</span>
          <button
            type="button"
            aria-pressed={study.favorite}
            aria-label={study.favorite ? `${study.title} 즐겨찾기 해제` : `${study.title} 즐겨찾기`}
            onClick={() => onResult(toggleFavorite(study.id))}
            className={`relative z-10 flex size-7 shrink-0 items-center justify-center rounded-lg hover:bg-surface-2 ${focusRing} ${
              study.favorite ? "text-brand" : "text-muted"
            }`}
          >
            <svg width={16} height={16} viewBox="0 0 24 24" fill={study.favorite ? "currentColor" : "none"} stroke="currentColor" strokeWidth={1.8} strokeLinejoin="round" aria-hidden>
              <path d="M12 4.5l2.3 4.8 5.2.7-3.8 3.7.9 5.2L12 16.4l-4.6 2.5.9-5.2L4.5 10l5.2-.7L12 4.5Z" />
            </svg>
          </button>

          <details className="relative z-10">
            <summary
              aria-label={`${study.title} 메뉴`}
              className={`flex size-7 shrink-0 cursor-pointer list-none items-center justify-center rounded-lg text-muted hover:bg-surface-2 ${focusRing}`}
            >
              <AppIcon name="dots" size={16} />
            </summary>
            <div className="absolute right-0 z-20 mt-1 flex w-56 flex-col gap-1 rounded-xl border border-line bg-white p-2 shadow-md">
              <label className="flex flex-col gap-1 px-1 pb-1 text-[11px] font-medium leading-4 text-muted">
                폴더 이동
                <select
                  value={validFolder ?? ""}
                  onChange={(e) => onResult(moveStudy(study.id, e.target.value || null))}
                  className="rounded-lg border border-line bg-white px-2 py-1.5 text-[13px] leading-5 text-ink focus:border-brand focus:outline-none"
                >
                  <option value="">미분류</option>
                  {folderTree(folders).flatMap((root) => [
                    <option key={root.id} value={root.id}>
                      {root.name}
                    </option>,
                    ...root.children.map((c) => (
                      <option key={c.id} value={c.id}>
                        {"  └ "}
                        {c.name}
                      </option>
                    )),
                  ])}
                </select>
              </label>
              <button
                type="button"
                className={menuBtn}
                onClick={(e) => {
                  closeMenu(e);
                  setEditingTags(true);
                }}
              >
                태그 편집
              </button>
              {isMaterial && (
                <button
                  type="button"
                  className={menuBtn}
                  onClick={(e) => {
                    closeMenu(e);
                    setShowMaterial((v) => !v);
                  }}
                >
                  {showMaterial ? "자료 닫기" : "자료 보기"}
                </button>
              )}
              <p className="px-3 pt-1 text-[11px] font-medium leading-4 text-muted">복습 주기</p>
              {INTERVAL_DAYS.map((d) => (
                <button
                  key={d}
                  type="button"
                  className={menuBtn}
                  onClick={(e) => {
                    closeMenu(e);
                    onResult(rescheduleReview(study.id, d));
                  }}
                >
                  {d === 1 ? "내일 복습" : `${d}일 뒤 복습`}
                </button>
              ))}
              <button
                type="button"
                className="mt-1 rounded-lg border-t border-line px-3 py-2 text-left text-[12px] font-semibold leading-4 text-bad-fg hover:bg-bad-bg"
                onClick={(e) => {
                  closeMenu(e);
                  if (window.confirm(`‘${study.title}’을(를) 삭제할까요? 쓴 글과 그림이 이 기기에서 지워져요.`)) onResult(deleteStudy(study.id));
                }}
              >
                주제 삭제
              </button>
            </div>
          </details>
        </div>

        {editingTags ? (
          <div className="relative z-10 flex flex-col gap-2 md:pl-9">
            <TagInput
              id={`tags-${study.id}`}
              tags={study.tags}
              onChange={(next) => onResult(updateStudyTags(study.id, next))}
              suggestions={tagSuggestions}
            />
            <button type="button" onClick={() => setEditingTags(false)} className={`self-start rounded-lg px-2 py-1 text-[12px] font-semibold leading-4 text-brand hover:bg-brand-50 ${focusRing}`}>
              태그 편집 끝
            </button>
          </div>
        ) : (
          study.tags.length > 0 && (
            <ul aria-label="태그" className="flex flex-wrap gap-1 pl-8 md:pl-9">
              {study.tags.map((t) => (
                <li key={t} className="rounded-md bg-surface-2 px-2 py-1 text-[11px] font-medium leading-[14px] text-ink">
                  #{t}
                </li>
              ))}
            </ul>
          )
        )}

        {isMaterial && showMaterial && (
          <p
            tabIndex={0}
            aria-label="내 자료 내용"
            className="relative z-10 max-h-48 overflow-y-auto md:ml-9 whitespace-pre-wrap rounded-xl bg-surface px-3 py-2 text-[12px] leading-[18px] text-ink focus-visible:outline-2 focus-visible:outline-brand"
          >
            {study.materialText}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 pl-8 pt-1 md:pl-9">
          <p className="text-[12px] leading-[18px] text-muted">
            {monthDay(last?.completedAt ?? study.createdAt)}
            {format ? ` · ${format}` : ""}
            <span className="tabular-nums"> · 시도 {study.attempts.length}회</span>
            <span className="md:hidden"> · {basis}</span>
          </p>
          <div className="flex items-center gap-2">
            <span
              className={`hidden rounded-full px-3 py-1 text-[12px] font-semibold leading-5 tabular-nums md:inline-block ${due ? "bg-brand text-white" : soon ? "bg-brand-50 text-brand-900" : "bg-surface-2 text-muted"}`}
            >
              {next}
            </span>
          </div>
        </div>
        {study.mode === "general" && (
          <p className="pl-8 text-[11px] leading-4 text-muted md:pl-9">교재와 함께 확인하길 권장해요. AI 일반 지식 기준이라 교재 내용과 다를 수 있어요.</p>
        )}
      </article>
    </li>
  );
}

const VIEW_TITLE = { all: "전체 학습", today: "오늘의 복습", favorites: "즐겨찾기", unfiled: "미분류" } as const;

/** 내 학습 화면. */
export function TopicsList() {
  const raw = useSyncExternalStore(subscribeStudies, getStudiesSnapshot, getServerStudiesSnapshot);
  const foldersRaw = useSyncExternalStore(subscribeFolders, getFoldersSnapshot, getServerFoldersSnapshot);
  const today = useSyncExternalStore(subscribeToday, getTodaySnapshot, getServerTodaySnapshot);
  const studies = useMemo(() => parseStudies(raw), [raw]);
  const folders = useMemo(() => parseFolders(foldersRaw), [foldersRaw]);

  const [pickedView, setView] = useState<TopicView>({ kind: "all" });
  const [pickedTags, setPickedTags] = useState<string[]>([]);
  const [modeFilter, setModeFilter] = useState<ModeFilter>("all");
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");

  // 서버에서는 오늘 값이 0 이다. 브라우저에서 저장된 학습을 읽기 전에 '비어 있음'이 번쩍이지 않게 한다.
  const ready = today !== 0;

  // 보던 폴더가 지워졌다면 전체로 돌아간다.
  const view: TopicView = pickedView.kind === "folder" && !folders.some((f) => f.id === pickedView.id) ? { kind: "all" } : pickedView;

  const allTags = useMemo(() => collectTags(studies), [studies]);
  // 선택한 태그가 모든 주제에서 사라졌다면(삭제·편집) 거르기에서도 뺀다.
  const activeTags = pickedTags.filter((t) => allTags.some((a) => a.tag.toLowerCase() === t.toLowerCase()));
  const toggleTag = (t: string) =>
    setPickedTags(hasTag(activeTags, t) ? activeTags.filter((x) => x.toLowerCase() !== t.toLowerCase()) : [...activeTags, t]);

  const known = new Set(folders.map((f) => f.id));
  const folderOf = (s: Study) => (s.folderId && known.has(s.folderId) ? s.folderId : null);
  const inView = (s: Study): boolean => {
    switch (view.kind) {
      case "all":
        return true;
      case "today":
        return isDue(s, today);
      case "favorites":
        return s.favorite;
      case "unfiled":
        return !folderOf(s);
      case "folder":
        return folderIdsWithin(folders, view.id).includes(folderOf(s) ?? "");
    }
  };

  const q = query.trim().toLowerCase();
  const shown = studies
    .filter(inView)
    .filter((s) => modeFilter === "all" || s.mode === modeFilter)
    .filter((s) => activeTags.every((t) => hasTag(s.tags, t)))
    .filter(
      (s) => !q || [s.title, s.purpose, s.scope, s.question.text, s.materialText, ...s.tags].some((t) => t.toLowerCase().includes(q)),
    )
    .sort((a, b) => (lastAttempt(b)?.completedAt ?? b.createdAt) - (lastAttempt(a)?.completedAt ?? a.createdAt));

  const path = view.kind === "folder" ? folderPath(folders, view.id) : [];
  const title = view.kind === "folder" ? (path[path.length - 1]?.name ?? "") : VIEW_TITLE[view.kind];
  const filtered = modeFilter !== "all" || activeTags.length > 0 || q !== "";

  const sidebar = (
    <FolderSidebar
      view={view}
      onView={setView}
      folders={folders}
      studies={studies}
      today={today}
      tags={allTags}
      activeTags={activeTags}
      onToggleTag={toggleTag}
      onError={setError}
    />
  );

  return (
    <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-4 px-4 py-6 md:flex-row md:items-start md:gap-8 md:px-8 md:py-8 xl:px-[88px]">
      {/* 모바일: 접어 두는 분류 / PC: 왼쪽 사이드바 */}
      <details className="rounded-2xl border border-line bg-surface-2 md:hidden">
        <summary className={`flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 text-[14px] font-semibold leading-5 text-ink ${focusRing}`}>
          <span>분류 · {title}</span>
          <span className="text-muted">
            <AppIcon name="chevron" size={16} />
          </span>
        </summary>
        <div className="px-3 pb-3">{sidebar}</div>
      </details>
      <aside className="hidden w-[260px] shrink-0 rounded-2xl border border-line bg-white p-[17px] md:sticky md:top-20 md:block md:max-h-[calc(100dvh-6rem)] md:overflow-y-auto">
        {sidebar}
      </aside>

      <div className="flex min-w-0 flex-1 flex-col gap-6">
        <header className="flex flex-col gap-3">
          <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3 border-b border-line pb-[17px]">
            <div className="flex flex-col gap-1">
              <p className="text-[12px] leading-[18px] text-muted">{view.kind === "folder" ? path.map((f) => f.name).join(" / ") : "내 학습"}</p>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-[28px] font-semibold leading-9 tracking-[-0.25px] text-ink">{title}</h1>
                <span className="inline-flex items-center gap-1 rounded-full border border-line bg-surface px-2.5 py-1 text-[11px] font-medium leading-4 text-muted">
                  <AppIcon name="lock" size={12} />
                  기본 비공개
                </span>
              </div>
              <p className="text-[14px] leading-5 text-muted tabular-nums">{shown.length}개의 학습 주제</p>
            </div>
            <div className="flex w-full items-center gap-2 md:w-auto">
              <div className="relative w-full md:w-56">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted">
                  <AppIcon name="search" size={16} />
                </span>
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="주제, 태그 검색"
                  aria-label="주제, 태그, 자료 내용 검색"
                  className="w-full rounded-full border border-line bg-white py-1.5 pl-9 pr-3 text-[12px] leading-4 text-ink placeholder:text-muted focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/30"
                />
              </div>
              <details className="relative shrink-0">
                <summary
                  aria-label="자료 기준으로 거르기"
                  className={`flex size-9 cursor-pointer list-none items-center justify-center rounded-full border bg-white text-ink hover:bg-surface-2 [&::-webkit-details-marker]:hidden ${focusRing} ${modeFilter !== "all" ? "border-brand text-brand" : "border-line"}`}
                >
                  <AppIcon name="filter" size={16} />
                </summary>
                <div role="group" aria-label="자료 기준" className="absolute right-0 z-20 mt-1 flex w-44 flex-col rounded-xl border border-line bg-white p-1 shadow-md">
                  {MODE_FILTERS.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      aria-pressed={modeFilter === f.id}
                      onClick={(e) => {
                        setModeFilter(f.id);
                        e.currentTarget.closest("details")?.removeAttribute("open");
                      }}
                      className={`rounded-lg px-3 py-2 text-left text-[12px] font-semibold leading-4 ${focusRing} ${modeFilter === f.id ? "bg-brand-50 text-brand-900" : "text-ink hover:bg-surface-2"}`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </details>
            </div>
          </div>
          {activeTags.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              {activeTags.map((t) => (
                <span key={t} className="inline-flex items-center gap-1 rounded-full bg-brand-50 py-1 pl-2.5 pr-1 text-[12px] font-medium leading-4 text-brand-900">
                  #{t}
                  <button type="button" aria-label={`${t} 태그 거르기 해제`} onClick={() => toggleTag(t)} className={`flex size-4 items-center justify-center rounded-full text-[13px] leading-none hover:bg-brand/15 ${focusRing}`}>
                    ×
                  </button>
                </span>
              ))}
              {activeTags.length > 1 && <span className="text-[11px] leading-4 text-muted">선택한 태그가 모두 붙은 주제만 보여요.</span>}
            </div>
          )}
        </header>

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
          <section className="flex flex-col items-center gap-3 rounded-2xl border border-line bg-white px-6 py-10 text-center">
            <h2 className="text-[16px] font-semibold leading-[22px] text-ink">아직 저장된 학습이 없어요</h2>
            <p className="max-w-[420px] text-[13px] leading-5 text-muted">
              강의 노트를 붙여 넣거나, 종이책으로 공부한 주제명만 입력해서 첫 설명을 시작해 보세요. 설명을 한 번 완료하면 이곳에 쌓여요.
            </p>
            <Link href="/topics/new" className={`inline-flex items-center gap-1.5 rounded-full bg-brand px-5 py-2.5 text-[13px] font-semibold leading-5 text-white hover:bg-brand-900 ${focusRing}`}>
              <AppIcon name="plus" size={16} />새 학습 시작
            </Link>
          </section>
        ) : shown.length === 0 ? (
          <p role="status" className="rounded-2xl border border-dashed border-line px-4 py-10 text-center text-[13px] leading-5 text-muted">
            {filtered
              ? "이 조건에 맞는 주제가 없어요."
              : view.kind === "folder"
                ? "이 폴더에는 아직 학습이 없어요. 새 학습을 시작할 때 이 폴더를 고르거나, 다른 학습의 메뉴에서 폴더를 옮길 수 있어요."
                : view.kind === "today"
                  ? "오늘 복습할 주제가 없어요."
                  : view.kind === "favorites"
                    ? "즐겨찾기한 학습이 없어요. 카드의 별 모양을 눌러 추가해 보세요."
                    : "이 보기에 해당하는 학습이 없어요."}
          </p>
        ) : (
          <ul aria-label="학습 주제 목록" className="flex flex-col gap-2">
            {shown.map((s) => (
              <TopicCard
                key={s.id}
                study={s}
                today={today}
                folders={folders}
                tagSuggestions={allTags.map((t) => t.tag)}
                onResult={(ok) => setError(ok ? "" : "저장하지 못했어요. 잠시 뒤 다시 시도해 주세요.")}
              />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
