"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useMemo, useRef, useSyncExternalStore } from "react";
import { EvaluatingView } from "@/features/evaluation/components/EvaluatingView";
import {
  getEvalRequestsSnapshot,
  hasDrawing,
  getServerEvalRequestsSnapshot,
  requestEvaluation,
  subscribeEvalRequests,
} from "@/features/evaluation/eval-requests";
import { DrawingPreview } from "@/features/evaluation/components/DrawingPreview";
import { ScheduleCard } from "@/features/evaluation/components/ScheduleCard";
import {
  dueLabel,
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

/**
 * 저장한 시도를 AI 에게 확인받을지 묻는 팝업(PC 는 가운데, 모바일은 아래 시트).
 * 평가는 사용자가 버튼을 눌러야만 요청하고, 보내는 내용을 먼저 보여 준다.
 */
export function FeedbackRequestModal({
  studyId,
  onClose,
  onLater,
  onDone,
}: {
  studyId: string;
  /** X·Esc: 팝업만 닫는다. */
  onClose: () => void;
  /** '나중에 하기': 호출한 쪽이 화면을 옮긴다. */
  onLater: () => void;
  onDone?: () => void;
}) {
  const raw = useSyncExternalStore(subscribeStudies, getStudiesSnapshot, getServerStudiesSnapshot);
  const today = useSyncExternalStore(subscribeToday, getTodaySnapshot, getServerTodaySnapshot);
  const study = useMemo(() => parseStudies(raw).find((s) => s.id === studyId) ?? null, [raw, studyId]);
  const attempt = study ? lastAttempt(study) : null;

  const ref = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const requests = useSyncExternalStore(subscribeEvalRequests, getEvalRequestsSnapshot, getServerEvalRequestsSnapshot);
  const current = requests.find((r) => r.attemptId === attempt?.id);
  const loading = current?.status === "pending";
  const error = current?.status === "failed" ? current.message : "";
  // 팝업을 떠난 뒤에 응답이 오면 화면을 옮기지 않는다.
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const ready = study !== null && attempt !== null && today !== 0;

  // 다른 화면으로 가면 Next 는 이 화면을 없애지 않고 숨겨 둔다(Cache Components 의 Activity).
  // 모달을 연 채 숨기면 보이지 않는 팝업이 새 화면의 클릭을 모두 막으므로, 숨길 때 닫는다.
  useLayoutEffect(() => {
    const d = ref.current;
    if (ready && d && !d.open) d.showModal();
    return () => d?.close();
  }, [ready]);

  if (!study || !attempt || today === 0) return null;

  const isMaterial = study.mode === "material";
  const length = attempt.answerText.trim().length;
  const drawn = hasDrawing(attempt);
  const savedOn = new Date(attempt.completedAt).toLocaleDateString("ko-KR", { month: "long", day: "numeric" });

  async function request() {
    if (loading || !study || !attempt) return;
    const message = await requestEvaluation(study, attempt);
    if (!message && mounted.current) onDone?.();
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby="eval-ask-title"
      // 확인하는 중에는 Esc 로 닫지 않는다(나가려면 아래 버튼을 누른다).
      onCancel={(e) => {
        e.preventDefault();
        if (!loading) onClose();
      }}
      className="m-0 mt-auto max-h-[92dvh] w-full max-w-none overflow-y-auto break-keep rounded-t-2xl border border-line bg-white p-0 text-ink shadow-[0_25px_50px_-12px_rgba(0,0,0,0.25)] backdrop:bg-[rgba(232,229,240,0.75)] md:m-auto md:max-w-[512px] md:rounded-2xl"
    >
      {loading ? (
        <EvaluatingView
          savedLabel={study.schedule?.status === "active" ? `복기 저장 · ${dueLabel(study, today)} 복습 예약됨` : "복기 저장 완료"}
          onLeave={() => router.push("/review-items")}
        />
      ) : (
        <>
          <div className="flex items-center justify-between gap-3 border-b border-line bg-surface-2 px-4 py-2 md:px-6 md:py-4">
            <div className="flex min-w-0 items-center gap-2 md:gap-4">
              <Image src="/feedback/modal-mascot.png" alt="" width={44} height={44} className="size-9 shrink-0 md:size-11" />
              <div className="flex min-w-0 flex-col md:gap-0.5">
                <div className="flex flex-wrap items-center gap-1">
                  <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-medium leading-4 text-brand-900">
                    {isMaterial ? "내 자료 기반" : "AI 지식 기반"}
                  </span>
                  <span className="text-[12px] leading-[18px] text-muted">복기를 저장했어요 · {savedOn}</span>
                </div>
                <p className="truncate text-[16px] font-semibold leading-[22px]">{study.title}</p>
              </div>
            </div>
            <button type="button" onClick={onClose} aria-label="닫기" className={`grid size-8 shrink-0 place-items-center rounded-xl hover:bg-white ${focusRing}`}>
              <Image src="/feedback/close-16.svg" alt="" width={16} height={16} />
            </button>
          </div>

          <div className="flex flex-col gap-2 p-4 md:gap-4 md:p-6">
            <div className="flex flex-col gap-1">
              <h2 id="eval-ask-title" className="text-[16px] font-semibold leading-[22px]">
                AI에게 확인받을까요?
              </h2>
              <p className="whitespace-pre-line text-[12px] leading-[19.5px] text-muted md:text-[14px] md:leading-[22.75px]">
                {isMaterial
                  ? "등록한 자료와 비교해서, 항목마다 자료 원문을 함께 보여 드려요."
                  : "AI 일반 지식을 기준으로 해요.\n교재와 비교한 평가가 아니며, 읽으신 책에서 빠졌다고 단정하지 않아요."}
              </p>
            </div>

            <div className="flex flex-col gap-1 rounded-xl border border-line bg-surface p-2 md:p-4">
              <p className="text-[12px] font-semibold leading-4">이번에 보내는 내용</p>
              <ul className="flex list-disc flex-col pl-4 text-[12px] leading-[18px] text-muted marker:text-brand md:text-[14px] md:leading-5">
                <li>질문과 쓴 글 ({length.toLocaleString()}자)</li>
                {drawn && <li>그림판 전체(도형·글자·손글씨)</li>}
                {isMaterial && <li>등록한 자료 ({study.materialText.length.toLocaleString()}자)</li>}
              </ul>
              {drawn && attempt.scene && <DrawingPreview scene={attempt.scene} />}
            </div>

            <ScheduleCard study={study} today={today} />

            {length === 0 && !drawn && <p className="text-[13px] leading-5 text-muted">글로 쓴 내용이 없어서 확인할 수 없어요. 다시 설명할 때 글도 함께 남겨 주세요.</p>}
            {error && (
              <p role="alert" className="rounded-xl bg-bad-bg px-3 py-2 text-[12px] leading-[18px] text-bad-fg">
                {error}
              </p>
            )}
          </div>

          <div className="flex flex-col-reverse gap-1 border-t border-line bg-surface px-4 py-2 md:flex-row md:items-center md:justify-between md:px-6 md:py-4">
            <div className="flex items-center justify-between gap-2 md:contents">
              <Link href="/review-items" className={`rounded-lg py-2 text-[12px] font-semibold leading-4 text-muted hover:text-ink md:mr-auto ${focusRing}`}>
                복습할 개념 보기
              </Link>
              <button type="button" onClick={onLater} className={`rounded-xl border border-line bg-white px-4 py-2 text-[12px] font-semibold leading-4 text-muted hover:bg-surface-2 ${focusRing}`}>
                나중에 하기
              </button>
            </div>
            {(length > 0 || drawn) && (
              <button
                type="button"
                onClick={request}
                className={`flex items-center justify-center gap-1 rounded-full bg-brand px-6 py-2 text-[14px] font-semibold leading-5 text-white hover:bg-brand-900 md:ml-1 md:text-[12px] md:leading-4 ${focusRing}`}
              >
                <Image src="/feedback/sparkle-16.svg" alt="" width={16} height={16} />
                {error ? "다시 시도" : "AI 피드백 받기"}
              </button>
            )}
          </div>
        </>
      )}
    </dialog>
  );
}
