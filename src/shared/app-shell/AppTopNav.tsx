"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMemo, useSyncExternalStore } from "react";
import { Icon } from "@/features/landing/components/ui";
import {
  getServerStudiesSnapshot,
  getServerTodaySnapshot,
  getStudiesSnapshot,
  getTodaySnapshot,
  isDue,
  parseStudies,
  subscribeStudies,
  subscribeToday,
} from "@/features/review/study-store";
import { getReviewItemsSnapshot, getServerEvaluationSnapshot, parseReviewItems, subscribeEvaluations } from "@/features/evaluation/evaluation-store";
import { AppIcon } from "@/shared/ui/icons";
import { isTabPage, NAV_ITEMS, useActiveTab } from "./useActiveTab";

/**
 * 서비스 상단 바. PC 에서는 메뉴 3개를 보여주고, 모바일의 홈·내 학습 주제 화면에서는 하단 탭이 메뉴를 맡는다.
 * 작성·복습 화면은 하단 탭이 없으므로 모바일에서도 메뉴 줄을 그대로 둔다.
 */
export function AppTopNav() {
  const pathname = usePathname();
  const active = useActiveTab();
  const tabPage = isTabPage(pathname);

  const raw = useSyncExternalStore(subscribeStudies, getStudiesSnapshot, getServerStudiesSnapshot);
  const today = useSyncExternalStore(subscribeToday, getTodaySnapshot, getServerTodaySnapshot);
  const dueCount = useMemo(
    () => (today === 0 ? 0 : parseStudies(raw).filter((s) => isDue(s, today)).length),
    [raw, today],
  );

  const itemsRaw = useSyncExternalStore(subscribeEvaluations, getReviewItemsSnapshot, getServerEvaluationSnapshot);
  // 처리하지 않은 AI 제안 수. 이 기기의 학습에 속한 항목만 센다.
  const studyIds = useMemo(() => new Set(parseStudies(raw).map((s) => s.id)), [raw]);
  const pendingCount = useMemo(
    () => parseReviewItems(itemsRaw).filter((i) => i.status === "pending" && studyIds.has(i.studyId)).length,
    [itemsRaw, studyIds],
  );

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur">
      <div className="mx-auto flex w-full max-w-[1216px] flex-wrap items-center gap-x-6 gap-y-1 px-4 py-2 md:px-8">
        <Link href="/home" className="flex shrink-0 items-center gap-2 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
          <span className="flex size-7 items-center justify-center rounded-md bg-brand">
            <Icon name="header-logo" />
          </span>
          <span className="text-[18px] font-semibold leading-6 text-ink">보끼와 복기</span>
        </Link>

        <nav
          aria-label="서비스 메뉴"
          className={`order-3 -mx-1 basis-full gap-0.5 overflow-x-auto [scrollbar-width:none] md:order-none md:mx-0 md:flex md:basis-auto [&::-webkit-scrollbar]:hidden ${
            tabPage ? "hidden" : "flex"
          }`}
        >
          {NAV_ITEMS.map((t) => {
            const current = active === t.key;
            return (
              <Link
                key={t.key}
                href={t.href}
                aria-current={current ? "page" : undefined}
                className={`shrink-0 rounded-lg px-3 py-1.5 text-[14px] font-semibold leading-5 tracking-[0.1px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                  current ? "bg-brand-50 text-brand-900" : "text-muted hover:bg-surface-2"
                }`}
              >
                {t.label}
                {t.key === "review" && pendingCount > 0 && <span className="tabular-nums"> ({pendingCount})</span>}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-2">
          {dueCount > 0 && (
            <Link
              href="/home"
              className="hidden rounded-full border border-line bg-surface px-3 py-1.5 text-[11px] font-medium leading-4 text-muted tabular-nums hover:bg-surface-2 md:inline-block"
            >
              오늘 복습 대기 {dueCount}건
            </Link>
          )}
          <Link
            href="/topics/new"
            className="inline-flex items-center justify-center gap-1.5 rounded-full bg-brand px-4 py-2 text-[13px] font-semibold leading-5 tracking-[0.1px] text-white shadow-sm hover:bg-brand-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            <AppIcon name="plus" size={16} />새 학습 시작
          </Link>
          <span aria-label="내 계정" className="hidden size-8 items-center justify-center rounded-full bg-brand-50 text-[12px] font-semibold leading-4 text-brand-900 md:flex">
            보
          </span>
        </div>
      </div>
    </header>
  );
}
