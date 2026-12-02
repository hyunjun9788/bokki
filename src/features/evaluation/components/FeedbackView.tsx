"use client";

import Link from "next/link";
import { useMemo, useState, useSyncExternalStore } from "react";
import { FlowSteps } from "@/shared/ui/FlowSteps";
import {
  getEvaluationsSnapshot,
  getReviewItemsSnapshot,
  getServerEvaluationSnapshot,
  parseEvaluations,
  parseReviewItems,
  saveEvaluation,
  subscribeEvaluations,
} from "@/features/evaluation/evaluation-store";
import { isMockModel, type EvalRequest, type EvalResponse } from "@/features/evaluation/types";
import { ReviewItemCard } from "@/features/evaluation/components/ReviewItemCard";
import {
  getServerStudiesSnapshot,
  getServerTodaySnapshot,
  getStudiesSnapshot,
  getTodaySnapshot,
  attemptFormat,
  lastAttempt,
  parseStudies,
  subscribeStudies,
  subscribeToday,
} from "@/features/review/study-store";

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-2.5">
      <h2 className="text-[14px] font-semibold leading-5 text-ink">{title}</h2>
      {children}
    </section>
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

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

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
  const hasDrawing = attemptFormat(attempt) === "drawing" || attemptFormat(attempt) === "both";
  const text = attempt.answerText.trim();

  async function request() {
    if (loading || !study || !attempt) return;
    setLoading(true);
    setError("");
    const body: EvalRequest = {
      basis: study.mode,
      title: study.title,
      question: study.question.text,
      answerText: text,
      materialText: isMaterial ? study.materialText : "",
    };
    try {
      const res = await fetch("/api/evaluate", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      const data: unknown = await res.json().catch(() => null);
      if (!res.ok) {
        const msg = typeof data === "object" && data !== null && "error" in data && typeof data.error === "string" ? data.error : "";
        setError(msg || "평가하지 못했어요. 쓴 내용은 그대로 남아 있어요. 잠시 뒤 다시 시도해 주세요.");
        return;
      }
      if (!saveEvaluation(study.id, attempt.id, data as EvalResponse)) setError("결과를 저장하지 못했어요. 저장 공간을 확인한 뒤 다시 시도해 주세요.");
    } catch {
      setError("연결하지 못했어요. 쓴 내용은 그대로 남아 있어요. 잠시 뒤 다시 시도해 주세요.");
    } finally {
      setLoading(false);
    }
  }

  const result = evaluation?.result;
  const strengths = result?.status === "ok" ? result.items.filter((i) => i.kind === "strength") : [];
  const gaps = items.filter((i) => i.kind === "gap");
  const checks = items.filter((i) => i.kind === "check");

  return (
    <div className="mx-auto flex w-full max-w-[760px] flex-col gap-6 px-4 py-6 md:px-8 md:py-10">
      <header className="flex flex-col gap-1.5">
        <FlowSteps current={3} className="mb-2" />
        <h1 className="text-[22px] font-semibold leading-7 text-ink md:text-[28px] md:leading-9">{study.title}</h1>
        <p className="text-[12px] leading-[18px] text-muted">복기를 저장했어요.</p>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className={`rounded-full px-2.5 py-1 text-[11px] font-medium leading-4 ${isMaterial ? "border border-line bg-white text-brand" : "bg-chip text-muted"}`}>
            {isMaterial ? "근거: 내 자료" : "근거: AI 일반 지식"}
          </span>
          <span className="rounded-full border border-line bg-surface px-2.5 py-1 text-[11px] font-medium leading-4 text-muted">점수 없이 항목으로 알려 드려요</span>
        </div>
      </header>

      {!evaluation && (
        <section className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-5">
          <div className="flex flex-col gap-1.5">
            <h2 className="text-[14px] font-semibold leading-5 text-ink">AI에게 확인받을까요?</h2>
            <p className="text-[13px] leading-5 text-muted">
              {isMaterial
                ? "등록한 자료와 비교해서, 항목마다 자료 원문을 함께 보여 드려요."
                : "AI 일반 지식을 기준으로 해요. 교재와 비교한 평가가 아니며, 읽으신 책에서 빠졌다고 단정하지 않아요."}
            </p>
          </div>
          <div className="rounded-xl bg-surface px-3 py-2.5 text-[12px] leading-[18px] text-ink">
            <p className="mb-1 font-semibold">이번에 보내는 내용</p>
            <ul className="list-disc pl-4 text-muted">
              <li>질문과 쓴 글({text.length.toLocaleString()}자)</li>
              {isMaterial && <li>등록한 자료 {study.materialText.length.toLocaleString()}자</li>}
            </ul>
            {hasDrawing && <p className="mt-1.5 text-warn-fg">그림은 이번 확인에 포함되지 않아요. 글 내용만 확인해요.</p>}
          </div>
          {text.length === 0 ? (
            <p className="text-[13px] leading-5 text-muted">글로 쓴 내용이 없어서 확인할 수 없어요. 다시 설명할 때 글도 함께 남겨 주세요.</p>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={request}
                disabled={loading}
                className={`inline-flex items-center rounded-full bg-brand px-5 py-2.5 text-[13px] font-semibold leading-5 text-white hover:bg-brand-900 disabled:cursor-not-allowed disabled:opacity-50 ${focusRing}`}
              >
                {loading ? "확인하는 중…" : error ? "다시 시도" : "AI 피드백 받기"}
              </button>
              <Link href="/topics" className={`rounded-full px-4 py-2.5 text-[13px] font-semibold leading-5 text-muted hover:bg-surface-2 ${focusRing}`}>
                나중에 하기
              </Link>
            </div>
          )}
          {error && (
            <p role="alert" className="rounded-xl bg-bad-bg px-3 py-2 text-[12px] leading-[18px] text-bad-fg">
              {error}
            </p>
          )}
        </section>
      )}

      {evaluation && result && (
        <>
          {isMockModel(evaluation.modelId) && (
            <p className="rounded-xl bg-warn-bg px-4 py-2.5 text-[12px] leading-[18px] text-warn-fg">
              연습용 모의 평가예요. 실제 AI가 아니라 단순한 키워드 비교이니 결과를 참고만 해 주세요. 모델: {evaluation.modelId} · 프롬프트: {evaluation.promptVersion}
            </p>
          )}

          {result.status === "withheld" ? (
            <section className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-5">
              <h2 className="text-[14px] font-semibold leading-5 text-ink">판단을 보류했어요</h2>
              <p className="text-[13px] leading-5 text-muted">{result.reason}</p>
              <div className="flex gap-2">
                <button type="button" onClick={request} disabled={loading} className={`rounded-full border border-brand bg-white px-4 py-2 text-[12px] font-semibold leading-4 text-brand hover:bg-brand-50 disabled:opacity-50 ${focusRing}`}>
                  {loading ? "확인하는 중…" : "다시 확인하기"}
                </button>
              </div>
            </section>
          ) : (
            <>
              {strengths.length > 0 && (
                <Section title="잘 설명한 부분">
                  <ul className="flex flex-col gap-2">
                    {strengths.map((s, i) => (
                      <li key={i} className="flex flex-col gap-2 rounded-2xl border border-line bg-white p-4">
                        <p className="text-[14px] leading-6 text-ink">{s.text}</p>
                        {s.evidenceExcerpt && (
                          <blockquote className="rounded-xl bg-surface px-3 py-2 text-[12px] leading-[18px] text-ink">
                            <span className="mb-0.5 block text-[11px] font-medium leading-4 text-muted">자료 원문</span>
                            {s.evidenceExcerpt}
                          </blockquote>
                        )}
                      </li>
                    ))}
                  </ul>
                </Section>
              )}
              {gaps.length > 0 && (
                <Section title="보완할 부분">
                  <p className="text-[12px] leading-[18px] text-muted">AI 제안은 확정된 오개념이 아니에요. 직접 확인해 수용·수정·보류하거나 삭제하세요.</p>
                  <ul className="flex flex-col gap-2">
                    {gaps.map((i) => (
                      <ReviewItemCard key={i.id} item={i} />
                    ))}
                  </ul>
                </Section>
              )}
              {checks.length > 0 && (
                <Section title="확인이 필요한 부분">
                  <ul className="flex flex-col gap-2">
                    {checks.map((i) => (
                      <ReviewItemCard key={i.id} item={i} />
                    ))}
                  </ul>
                </Section>
              )}
              {result.nextQuestions.length > 0 && (
                <Section title="다음 질문">
                  <ul className="flex flex-col gap-2">
                    {result.nextQuestions.map((q, i) => (
                      <li key={i} className="rounded-2xl border border-line bg-white p-4 text-[14px] leading-6 text-ink">
                        {q}
                      </li>
                    ))}
                  </ul>
                </Section>
              )}
            </>
          )}
        </>
      )}

      <div className="flex flex-wrap gap-2 border-t border-line pt-4">
        <Link href="/review-items" className={`rounded-full border border-line bg-white px-4 py-2 text-[12px] font-semibold leading-4 text-ink hover:bg-surface-2 ${focusRing}`}>
          검토 대기 보기
        </Link>
        <Link href="/topics" className={`rounded-full bg-brand px-4 py-2 text-[12px] font-semibold leading-4 text-white hover:bg-brand-900 ${focusRing}`}>
          내 학습으로
        </Link>
      </div>
    </div>
  );
}
