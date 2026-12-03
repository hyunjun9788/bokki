"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useSyncExternalStore } from "react";
import {
  getReviewItemsSnapshot,
  getServerEvaluationSnapshot,
  parseReviewItems,
  subscribeEvaluations,
  type ReviewItem,
} from "@/features/evaluation/evaluation-store";
import { getEvalRequestsSnapshot, getServerEvalRequestsSnapshot, subscribeEvalRequests } from "@/features/evaluation/eval-requests";
import { ReviewItemCard } from "@/features/evaluation/components/ReviewItemCard";
import {
  getServerStudiesSnapshot,
  getServerTodaySnapshot,
  getStudiesSnapshot,
  getTodaySnapshot,
  parseStudies,
  subscribeStudies,
  subscribeToday,
} from "@/features/review/study-store";

/**
 * 검토 대기 화면(기획서 5.4). AI가 제안한 보완·확인 항목은 확정된 오개념이 아니라 검토 대기 항목이며,
 * 사용자가 수용·수정·보류·삭제한다. 항목마다 근거 유형과(있으면) 자료 원문을 함께 보여 준다.
 */
export function ReviewItems() {
  const itemsRaw = useSyncExternalStore(subscribeEvaluations, getReviewItemsSnapshot, getServerEvaluationSnapshot);
  const studiesRaw = useSyncExternalStore(subscribeStudies, getStudiesSnapshot, getServerStudiesSnapshot);
  const today = useSyncExternalStore(subscribeToday, getTodaySnapshot, getServerTodaySnapshot);

  const requests = useSyncExternalStore(subscribeEvalRequests, getEvalRequestsSnapshot, getServerEvalRequestsSnapshot);

  const titles = useMemo(() => new Map(parseStudies(studiesRaw).map((s) => [s.id, s.title])), [studiesRaw]);
  const items = useMemo(
    () =>
      parseReviewItems(itemsRaw)
        .filter((i) => i.status !== "deleted" && titles.has(i.studyId))
        .sort((a, b) => b.createdAt - a.createdAt),
    [itemsRaw, titles],
  );

  const groups: { title: string; hint?: string; list: ReviewItem[] }[] = [
    { title: "확인할 개념", list: items.filter((i) => i.status === "pending") },
    { title: "나중에 볼 개념", hint: "나중에 다시 보려고 미뤄 둔 항목이에요.", list: items.filter((i) => i.status === "deferred") },
    { title: "복습에 추가한 개념", hint: "복습에 추가하거나 수정한 개념이에요.", list: items.filter((i) => i.status === "accepted" || i.status === "edited") },
  ];

  return (
    <div className="mx-auto flex w-full max-w-[1152px] flex-col gap-6 px-4 py-6 md:gap-8 md:px-8 md:py-8">
      <header className="flex items-center gap-4">
        <Image src="/landing/character-thinking.png" alt="" width={340} height={340} className="size-20 shrink-0 object-contain md:size-28" />
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="text-[22px] font-semibold leading-7 text-ink md:text-[28px] md:leading-9">한 번 더 살펴볼 개념</h1>
          <p className="text-[12px] leading-[18px] text-muted md:text-[14px] md:leading-5">
            AI가 찾아낸 헷갈리거나 부족한 개념이에요. 직접 확인하고, 다시 복습할 내용을 모아 보세요.
          </p>
        </div>
      </header>

      {requests.length > 0 && (
        <ul role="status" className="flex flex-col gap-2">
          {requests.map((r) => (
            <li
              key={r.attemptId}
              className={`flex flex-wrap items-center justify-between gap-2 rounded-xl px-4 py-2 text-[12px] leading-[18px] ${r.status === "failed" ? "bg-bad-bg text-bad-fg" : "bg-brand-50 text-brand-900"}`}
            >
              <span>
                {r.status === "failed" ? `‘${r.title}’ 확인에 실패했어요. ${r.message}` : `‘${r.title}’ 설명을 AI가 확인하고 있어요. 끝나면 살펴볼 개념이 여기에 보여요.`}
              </span>
              {r.status === "failed" && (
                <Link href={`/feedback?study=${r.studyId}`} className="font-semibold underline">
                  다시 시도하러 가기
                </Link>
              )}
            </li>
          ))}
        </ul>
      )}

      {today === 0 ? (
        <p role="status" className="px-1 py-8 text-center text-[13px] leading-5 text-muted">
          불러오는 중이에요…
        </p>
      ) : items.length === 0 ? (
        <section aria-label="살펴볼 개념 목록" className="flex flex-col items-center gap-3 rounded-2xl border border-line bg-white px-5 py-12 text-center">
          <p className="text-[16px] font-semibold leading-[22px] text-ink">아직 살펴볼 개념이 없어요</p>
          <p className="max-w-[420px] text-[13px] leading-5 text-muted">
            설명을 마친 뒤 ‘AI 피드백 받기’를 누르면 부족하거나 헷갈리는 개념이 여기에 모여요. 개념마다 근거 유형(내 자료 / AI 지식)과 해당 답안을 함께 보여 드려요.
          </p>
          <Link
            href="/home"
            className="mt-2 inline-flex items-center justify-center rounded-full border border-brand bg-white px-4 py-2.5 text-[12px] font-semibold leading-4 text-brand hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            오늘의 복습으로 가기
          </Link>
        </section>
      ) : (
        groups
          .filter((g) => g.list.length > 0)
          .map((g) => (
            <section key={g.title} aria-label={g.title} className="flex flex-col gap-3">
              <div className="flex flex-col gap-0.5">
                <h2 className="text-[14px] font-semibold leading-5 text-ink">
                  {g.title} <span className="tabular-nums text-muted">{g.list.length}개</span>
                </h2>
                {g.hint && <p className="text-[12px] leading-[18px] text-muted">{g.hint}</p>}
              </div>
              <ul className="grid gap-3 md:grid-cols-2">
                {g.list.map((i) => (
                  <ReviewItemCard key={i.id} item={i} studyTitle={titles.get(i.studyId)} />
                ))}
              </ul>
            </section>
          ))
      )}
    </div>
  );
}
