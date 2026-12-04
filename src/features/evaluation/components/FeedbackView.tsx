"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useSyncExternalStore } from "react";
import { FlowSteps } from "@/shared/ui/FlowSteps";
import {
  addExtension,
  getEvaluationsSnapshot,
  getReviewItemsSnapshot,
  getServerEvaluationSnapshot,
  parseEvaluations,
  parseReviewItems,
  subscribeEvaluations,
} from "@/features/evaluation/evaluation-store";
import { isMockModel } from "@/features/evaluation/types";
import { DrawingReadingCard } from "@/features/evaluation/components/DrawingReadingCard";
import { FeedbackRequestModal } from "@/features/evaluation/components/FeedbackRequestModal";
import {
  getEvalRequestsSnapshot,
  getServerEvalRequestsSnapshot,
  requestEvaluation,
  subscribeEvalRequests,
} from "@/features/evaluation/eval-requests";
import { ScheduleCard } from "@/features/evaluation/components/ScheduleCard";
import { ReviewItemCard } from "@/features/evaluation/components/ReviewItemCard";
import {
  getServerStudiesSnapshot,
  getServerTodaySnapshot,
  getStudiesSnapshot,
  getTodaySnapshot,
  lastAttempt,
  parseStudies,
  subscribeStudies,
  subscribeToday,
} from "@/features/review/study-store";

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

function Section({ title, icon, aside, children }: { title: string; icon: string; aside?: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-2 md:gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-1 text-[16px] font-semibold leading-[22px] text-ink md:text-[18px] md:leading-6">
          <Image src={`/feedback/${icon}-16.svg`} alt="" width={16} height={16} />
          {title}
        </h2>
        {aside && <p className="text-[12px] leading-[18px] tracking-[0.1px] text-muted">{aside}</p>}
      </div>
      {children}
    </section>
  );
}

const COUNT_TONE = { ok: "bg-ok-bg text-ok-fg", warn: "bg-warn-bg text-warn-fg", brand: "bg-brand-50 text-brand-900" } as const;

/** 항목 수 요약. 점수가 아니라 개수다. */
function Counts({ strength, check, gap, unsure }: { strength: number; check: number; gap: number; unsure: number }) {
  const list = [
    { label: "잘 이해", short: "이해", n: strength, tone: "ok" },
    { label: "잘못 이해", short: "오해", n: check, tone: "warn" },
    { label: "보완", short: "보완", n: gap, tone: "warn" },
    { label: "확인 필요", short: "확인", n: unsure, tone: "brand" },
  ] as const;
  return (
    <dl className="flex gap-1 md:gap-2">
      {list.map((c) => (
        <div key={c.label} className={`flex flex-1 items-center justify-between gap-2 rounded-xl px-2 py-1 md:flex-none md:flex-col md:items-start md:gap-1 md:px-4 md:py-2 ${COUNT_TONE[c.tone]}`}>
          <dt className="text-[11px] font-medium leading-4">
            <span className="md:hidden">{c.short}</span>
            <span className="hidden md:inline">{c.label}</span>
          </dt>
          <dd className="text-[12px] font-semibold leading-4 md:text-[18px] md:leading-6">
            {c.n}
            <span className="hidden md:inline">건</span>
          </dd>
        </div>
      ))}
    </dl>
  );
}

const retryClass = `flex items-center justify-center gap-1 rounded-full bg-brand px-4 py-2 text-[14px] font-semibold leading-5 tracking-[0.1px] text-white hover:bg-brand-900 ${focusRing}`;

function RetryLink({ studyId, className = "" }: { studyId: string; className?: string }) {
  return (
    <Link href={`/review?study=${studyId}`} className={`${retryClass} ${className}`}>
      <Image src="/feedback/eye-off-16.svg" alt="" width={16} height={16} />
      가리고 다시 설명하기
    </Link>
  );
}

/**
 * 피드백 화면(기획서 3장 4단계 '확인'). 평가는 사용자가 요청할 때만 한다.
 * 평가가 실패해도 쓴 노트는 그대로 두고 다시 시도할 수 있다.
 */
export function FeedbackView({ studyId }: { studyId: string | null }) {
  const studiesRaw = useSyncExternalStore(subscribeStudies, getStudiesSnapshot, getServerStudiesSnapshot);
  const today = useSyncExternalStore(subscribeToday, getTodaySnapshot, getServerTodaySnapshot);
  const evalsRaw = useSyncExternalStore(subscribeEvaluations, getEvaluationsSnapshot, getServerEvaluationSnapshot);
  const itemsRaw = useSyncExternalStore(subscribeEvaluations, getReviewItemsSnapshot, getServerEvaluationSnapshot);

  const study = useMemo(() => parseStudies(studiesRaw).find((s) => s.id === studyId) ?? null, [studiesRaw, studyId]);
  const attempt = study ? lastAttempt(study) : null;
  const evaluation = useMemo(
    () => (attempt ? (parseEvaluations(evalsRaw).find((e) => e.attemptId === attempt.id) ?? null) : null),
    [evalsRaw, attempt],
  );
  const items = useMemo(
    () => (evaluation ? parseReviewItems(itemsRaw).filter((i) => i.evaluationId === evaluation.id && i.status !== "deleted") : []),
    [itemsRaw, evaluation],
  );

  const router = useRouter();
  const requests = useSyncExternalStore(subscribeEvalRequests, getEvalRequestsSnapshot, getServerEvalRequestsSnapshot);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  // X 로 팝업을 닫은 시도. 다른 시도를 보면 팝업이 다시 뜬다.
  const [closedFor, setClosedFor] = useState<string | null>(null);

  if (today === 0) return <p className="px-4 py-8 text-[14px] leading-5 text-muted">불러오는 중이에요…</p>;
  if (!study || !attempt) {
    return (
      <div className="mx-auto flex w-full max-w-[720px] flex-col items-start gap-3 px-4 py-10">
        <p className="text-[14px] leading-5 text-muted">확인할 학습을 찾을 수 없어요. 삭제되었거나 이 기기에 저장된 학습이 아니에요.</p>
        <Link href="/topics" className="rounded-full bg-brand px-5 py-2 text-[13px] font-semibold leading-5 text-white hover:bg-brand-900">
          내 학습으로
        </Link>
      </div>
    );
  }

  const isMaterial = study.mode === "material";

  /** 판단 보류 뒤의 다시 확인 */
  async function request(correction = "") {
    if (loading || !study || !attempt) return;
    setLoading(true);
    setError("");
    setError(await requestEvaluation(study, attempt, correction));
    setLoading(false);
  }

  const result = evaluation?.result;
  const strengths = result?.status === "ok" ? result.items.filter((i) => i.kind === "strength") : [];
  const gaps = items.filter((i) => i.kind === "gap");
  const checks = items.filter((i) => i.kind === "check");
  const unsures = items.filter((i) => i.kind === "unsure");
  const extensions = result?.status === "ok" ? result.items.filter((i) => i.kind === "extend") : [];
  const added = parseReviewItems(itemsRaw).filter((i) => i.studyId === study.id && i.kind === "extend" && i.status !== "deleted");

  const ok = result?.status === "ok" ? result : null;
  const nextQuestions = ok?.nextQuestions ?? [];
  const savedOn = new Date(attempt.completedAt).toLocaleDateString("ko-KR", { month: "long", day: "numeric" });

  return (
    <>
      <div className="mx-auto flex w-full max-w-[1152px] flex-col gap-6 px-4 pb-24 pt-6 md:gap-8 md:px-6 md:py-8">
        <div className="-mb-2 flex flex-wrap items-center justify-between gap-2 md:-mb-4">
          <FlowSteps current={3} />
          <span className="rounded-full border border-line bg-white px-2 py-1 text-[11px] font-medium leading-4 text-muted">점수 없이 항목별 정리</span>
        </div>
        <section className="flex flex-col gap-2 rounded-2xl border border-line bg-white p-4 md:flex-row md:items-center md:justify-between md:gap-6 md:p-6">
          <div className="flex min-w-0 items-center gap-6">
            <Image src="/feedback/mascot.png" alt="" width={64} height={64} className="hidden shrink-0 md:block" />
            <div className="flex min-w-0 flex-1 flex-col gap-2 md:gap-1">
              <div className="flex flex-wrap items-center justify-between gap-1 md:justify-start">
                <span className="rounded-full bg-brand-50 px-2 py-1 text-[11px] font-medium leading-4 text-brand-900">
                  {isMaterial ? "내 자료 기반" : "AI 지식 기반"}
                </span>
                <p className="text-[12px] leading-[18px] tracking-[0.1px] text-muted">복기를 저장했어요 · {savedOn}</p>
              </div>
              <h1 className="text-[22px] font-semibold leading-7 tracking-[-0.15px] text-ink md:text-[28px] md:leading-9 md:tracking-[-0.25px]">{study.title}</h1>
            </div>
          </div>
          {ok && <Counts strength={strengths.length} check={checks.length} gap={gaps.length} unsure={unsures.length} />}
        </section>

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] lg:gap-8">
          <div className="flex min-w-0 flex-col gap-6 md:gap-8">
            {!evaluation && closedFor === attempt.id && (
              <section className="flex flex-col items-start gap-3 rounded-2xl border border-line bg-white p-5">
                <p className="text-[13px] leading-5 text-muted">아직 AI 확인을 받지 않았어요.</p>
                <button type="button" onClick={() => setClosedFor(null)} className={retryClass}>
                  AI 피드백 받기
                </button>
              </section>
            )}
            {evaluation && result && (
              <>
                {isMockModel(evaluation.modelId) && (
                  <p className="rounded-xl bg-warn-bg px-4 py-2.5 text-[12px] leading-[18px] text-warn-fg">
                    연습용 모의 평가예요. 실제 AI가 아니라 단순한 키워드 비교이니 결과를 참고만 해 주세요. 모델: {evaluation.modelId} · 프롬프트: {evaluation.promptVersion}
                  </p>
                )}

                {result.drawingReading && (
                  <DrawingReadingCard
                    key={evaluation.id}
                    scene={attempt.scene}
                    reading={result.drawingReading}
                    busy={loading || requests.some((r) => r.attemptId === attempt.id && r.status === "pending")}
                    error={error}
                    onCorrect={request}
                  />
                )}

                {result.status === "withheld" ? (
                  <section className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-5">
                    <h2 className="text-[14px] font-semibold leading-5 text-ink">판단을 보류했어요</h2>
                    <p className="text-[13px] leading-5 text-muted">{result.reason}</p>
                    <div className="flex gap-2">
                      {error && (
                <p role="alert" className="text-[12px] leading-[18px] text-bad-fg">
                  {error}
                </p>
              )}
              <button type="button" onClick={() => request()} disabled={loading} className={`rounded-full border border-brand bg-white px-4 py-2 text-[12px] font-semibold leading-4 text-brand hover:bg-brand-50 disabled:opacity-50 ${focusRing}`}>
                        {loading ? "확인하는 중…" : "다시 확인하기"}
                      </button>
                    </div>
                  </section>
                ) : (
                  <>
                    {result.summary && (result.summary.covered || result.summary.missing) && (
                      <section aria-label="종합 피드백" className="flex flex-col gap-2 rounded-2xl border border-line bg-white p-4 text-[14px] leading-[22px] md:p-6">
                        {result.summary.covered && (
                          <p>
                            <span className="mr-1 font-semibold text-ok-fg">정확히 설명한 범위</span>
                            {result.summary.covered}
                          </p>
                        )}
                        {result.summary.missing && (
                          <p>
                            <span className="mr-1 font-semibold text-warn-fg">더 살펴볼 범위</span>
                            {result.summary.missing}
                          </p>
                        )}
                      </section>
                    )}
                    {strengths.length > 0 && (
                      <Section title="잘 이해한 부분" icon="strength">
                        <ul className="flex flex-col gap-2">
                          {strengths.map((s, i) => (
                            <li key={i} className="flex flex-col gap-2 rounded-2xl border border-line bg-ok-bg p-4 md:p-6">
                              <p className="text-[14px] leading-[22.75px] text-ok-fg md:text-[16px] md:leading-6">{s.text}</p>
                              {s.evidenceExcerpt && (
                                <blockquote className="rounded-xl bg-white px-3 py-2 text-[12px] leading-[18px] text-ink">
                                  <span className="mb-0.5 block text-[11px] font-medium leading-4 text-muted">자료 원문</span>
                                  {s.evidenceExcerpt}
                                </blockquote>
                              )}
                            </li>
                          ))}
                        </ul>
                      </Section>
                    )}
                    {checks.length > 0 && (
                      <Section title={`잘못 이해한 부분 (${checks.length})`} icon="check" aside="직접 확인하고 복습할 내용을 골라 보세요">
                        <ul className="flex flex-col gap-2 md:gap-4">
                          {checks.map((i) => (
                            <ReviewItemCard key={i.id} item={i} />
                          ))}
                        </ul>
                      </Section>
                    )}
                    {gaps.length > 0 && (
                      <Section title={`보완할 부분 (${gaps.length})`} icon="gap">
                        <ul className="flex flex-col gap-2 md:gap-4">
                          {gaps.map((i) => (
                            <ReviewItemCard key={i.id} item={i} />
                          ))}
                        </ul>
                      </Section>
                    )}
                    {unsures.length > 0 && (
                      <Section title={`확인이 필요한 부분 (${unsures.length})`} icon="check" aside="AI가 단정하지 않은 내용이에요">
                        <ul className="flex flex-col gap-2 md:gap-4">
                          {unsures.map((i) => (
                            <ReviewItemCard key={i.id} item={i} />
                          ))}
                        </ul>
                      </Section>
                    )}
                    {extensions.length > 0 && (
                      <Section title="함께 보면 좋은 개념" icon="strength" aside="답에 꼭 필요한 내용은 아니에요">
                        <ul className="flex flex-col gap-2">
                          {extensions.map((x, i) => {
                            const saved = added.some((a) => (a.concept ?? a.text) === (x.concept ?? x.text));
                            return (
                              <li key={i} className="flex flex-col gap-2 rounded-2xl border border-line bg-white p-4 md:p-6">
                                {x.concept && <p className="text-[14px] font-semibold leading-5 text-ink">{x.concept}</p>}
                                <p className="text-[14px] leading-[22px] text-ink">{x.correct ?? x.text}</p>
                                {x.why && <p className="text-[12px] leading-[18px] text-muted">{x.why}</p>}
                                {x.outsideMaterial && (
                                  <p className="self-start rounded-full bg-chip px-2 py-1 text-[11px] font-medium leading-4 text-muted">등록한 자료 밖 · AI 일반 지식</p>
                                )}
                                {x.evidenceExcerpt && <blockquote className="rounded-xl bg-surface px-3 py-2 text-[12px] leading-[18px]">{x.evidenceExcerpt}</blockquote>}
                                <button
                                  type="button"
                                  disabled={saved}
                                  onClick={() => evaluation && addExtension(evaluation, x)}
                                  className={`self-end rounded-full border border-brand px-4 py-2 text-[12px] font-semibold leading-4 text-brand hover:bg-brand-50 disabled:border-line disabled:text-muted ${focusRing}`}
                                >
                                  {saved ? "✓ 복습에 추가됨" : "복습에 추가"}
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      </Section>
                    )}
                  </>
                )}
              </>
            )}
          </div>

          <aside className="flex min-w-0 flex-col gap-6">
            {evaluation && (
              <section className="flex flex-col gap-2 md:gap-4 md:rounded-2xl md:border md:border-line md:bg-white md:p-6">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-[16px] font-semibold leading-[22px] text-ink md:text-[18px] md:leading-6">다음 질문</h2>
                  <span className="hidden text-[11px] font-medium leading-4 text-brand md:block">5단계 · 다시 복습</span>
                </div>
                {nextQuestions.length > 0 && (
                  <ul className="flex flex-col gap-1">
                    {nextQuestions.map((q, i) => (
                      <li key={i}>
                        <Link
                          href={`/review?study=${study.id}&next=${i}`}
                          className={`flex items-start justify-between gap-2 rounded-2xl border border-line bg-white p-4 text-[14px] leading-5 text-ink hover:border-brand md:rounded-xl md:bg-surface ${focusRing}`}
                        >
                          <span className="min-w-0">{q}</span>
                          <Image src="/feedback/arrow-16.svg" alt="" width={16} height={16} className="mt-0.5 shrink-0" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
                <RetryLink studyId={study.id} className="max-md:hidden" />
              </section>
            )}
            <ScheduleCard study={study} today={today} />
            <Link href="/review-items" className={`self-start rounded-lg text-[12px] font-semibold leading-4 text-muted hover:text-ink ${focusRing}`}>
              복습할 개념 보기
            </Link>
          </aside>
        </div>
      </div>

      {/* 아직 확인받지 않은 시도는 팝업에서 요청한다. 결과가 저장되면 팝업이 사라지고 이 화면에 보인다. */}
      {!evaluation && closedFor !== attempt.id && (
        <FeedbackRequestModal studyId={study.id} onClose={() => setClosedFor(attempt.id)} onLater={() => router.push("/topics")} />
      )}

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white px-4 pb-[max(8px,env(safe-area-inset-bottom))] pt-2 md:hidden">
        <RetryLink studyId={study.id} />
      </div>
    </>
  );
}
