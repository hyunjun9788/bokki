"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  attemptFormat,
  completeReview,
  getStudy,
  INTERVAL_DAYS,
  lastAttempt,
  saveStudyDraft,
  type AttemptPayload,
  type Study,
} from "@/features/review/study-store";
import { getEvaluationsSnapshot, parseEvaluations } from "@/features/evaluation/evaluation-store";
import { FeedbackRequestModal } from "@/features/evaluation/components/FeedbackRequestModal";
import AttemptEditor from "@/features/attempts/components/AttemptEditor";

function Missing({ text }: { text: string }) {
  return (
    <div className="mx-auto flex w-full max-w-[720px] flex-col items-start gap-3 px-4 py-10">
      <p className="text-[14px] leading-5 text-muted">{text}</p>
      <Link href="/home" className="rounded-full bg-brand px-5 py-2 text-[13px] font-semibold leading-5 text-white hover:bg-brand-900">
        홈으로
      </Link>
    </div>
  );
}

/** 저장된 학습을 새 시도로 다시 설명한다. 이전 답은 기본으로 가려 두고, 열면 시도 기록에 남긴다(기획서 5.4). */
export default function ReviewWorkspace({ studyId, next }: { studyId: string | null; next: string | null }) {
  // 이 컴포넌트는 브라우저에서만 렌더링되므로(ReviewLoader) 저장소를 바로 읽어도 된다.
  const [study] = useState<Study | null>(() => (studyId ? getStudy(studyId) : null));
  if (!studyId) return <Missing text="어떤 학습을 복습할지 알 수 없어요. 홈에서 복습할 주제를 골라 주세요." />;
  if (!study) return <Missing text="이 학습을 찾을 수 없어요. 삭제되었거나 이 기기에 저장된 학습이 아니에요." />;
  return <ReviewEditor study={study} nextQuestion={findNextQuestion(study, next) ?? study.draft?.question} />;
}

/** ?next=<번호> 는 마지막 시도 평가의 '다음 질문' 중 하나를 가리킨다. */
function findNextQuestion(study: Study, next: string | null): string | undefined {
  if (next === null) return undefined;
  const attemptId = lastAttempt(study)?.id;
  const result = parseEvaluations(getEvaluationsSnapshot()).find((e) => e.attemptId === attemptId)?.result;
  return result?.status === "ok" ? result.nextQuestions[Number(next)] : undefined;
}

function ReviewEditor({ study, nextQuestion }: { study: Study; nextQuestion: string | undefined }) {
  const router = useRouter();
  const [done, setDone] = useState(false);
  const [asking, setAsking] = useState(false);
  const last = lastAttempt(study);
  const schedule = study.schedule;
  const active = schedule?.status === "active";
  const lastStep = INTERVAL_DAYS.length - 1;

  const tag = active ? `${INTERVAL_DAYS[schedule.step]}일 간격 복습` : "추가 복습";
  const hint = !active
    ? "복습 일정이 끝난 주제예요. 이번 시도는 기록으로 남겨요."
    : schedule.step < lastStep
      ? `완료하면 AI 확인을 받을지 묻고, ${INTERVAL_DAYS[schedule.step + 1]}일 뒤 복습이 예약돼요.`
      : "마지막 간격이에요. 완료하면 복습 일정이 끝나요. 필요하면 홈에서 다시 예약할 수 있어요.";

  const format = attemptFormat(last);
  return (
    <>
      <AttemptEditor
        title={study.title}
        mode={study.mode}
        materialText={study.materialText}
        question={
          nextQuestion
            ? { text: nextQuestion, source: study.mode === "material" ? "ai_material" : "ai_general", evidenceExcerpt: null, edited: false }
            : study.question
        }
        initial={study.draft}
        previousAnswer={last ? { text: last.answerText, hadDrawing: format === "drawing" || format === "both" } : null}
        backHref="/home"
        backLabel="홈으로"
        step={4}
        tag={tag}
        completeLabel="복습 완료"
        completeHint={hint}
        saved={done}
        onAskFeedback={() => setAsking(true)}
        save={(p: AttemptPayload) => saveStudyDraft(study.id, { ...p, question: nextQuestion })}
        complete={(p: AttemptPayload) => {
          if (!completeReview(study.id, { ...p, question: nextQuestion })) return false;
          setDone(true);
          setAsking(true);
          return true;
        }}
      />
      {done && asking && (
        <FeedbackRequestModal
          studyId={study.id}
          onClose={() => setAsking(false)}
          onLater={() => router.push("/topics")}
          onDone={() => {
            setAsking(false);
            router.push(`/feedback?study=${study.id}`);
          }}
        />
      )}
    </>
  );
}
