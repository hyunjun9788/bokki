"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { clearAttemptDraft, loadAttemptDraft, saveAttemptDraft } from "@/features/attempts/attempt-draft";
import { clearQuestionDraft, getQuestionDraftSnapshot, parseQuestionDraft, type QuestionDraft } from "@/features/questions/question-draft";
import { createStudy, INTERVAL_DAYS, type AttemptPayload } from "@/features/review/study-store";
import { clearTopicDraft, getTopicDraftSnapshot, parseTopicDraft, type TopicDraft } from "@/features/topics/topic-draft";
import { FeedbackRequestModal } from "@/features/evaluation/components/FeedbackRequestModal";
import AttemptEditor from "./AttemptEditor";

/** 새 학습의 첫 설명 작성. 쓰는 동안은 초안으로 자동 저장하고, 완료하면 학습으로 저장하며 복습을 예약한다. */
export default function WriteWorkspace() {
  // 이 컴포넌트는 브라우저에서만 렌더링되므로(WriteLoader) 초기값을 바로 읽어도 된다.
  const [topic] = useState<TopicDraft | null>(() => parseTopicDraft(getTopicDraftSnapshot()));
  const [question] = useState<QuestionDraft | null>(() => parseQuestionDraft(getQuestionDraftSnapshot()));

  if (!topic || !question) {
    return (
      <div className="mx-auto flex w-full max-w-[720px] flex-col items-start gap-3 px-4 py-10">
        <p className="text-[14px] leading-5 text-muted">
          {!topic ? "아직 입력한 주제가 없어요." : "아직 고른 질문이 없어요."} 먼저 {!topic ? "주제를" : "질문을"} 정해 주세요.
        </p>
        <Link
          href={!topic ? "/topics/new" : "/topics/new/questions"}
          className="rounded-full bg-brand px-5 py-2 text-[13px] font-semibold leading-5 text-white hover:bg-brand-900"
        >
          {!topic ? "새 학습 시작" : "질문 고르러 가기"}
        </Link>
      </div>
    );
  }
  return <NewStudyEditor topic={topic} question={question} />;
}

function NewStudyEditor({ topic, question }: { topic: TopicDraft; question: QuestionDraft }) {
  const router = useRouter();
  const [savedId, setSavedId] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);
  const [restored] = useState(() => loadAttemptDraft(topic.savedAt, question.savedAt));

  return (
    <>
      <AttemptEditor
        title={topic.title}
        mode={topic.mode}
        materialText={topic.materialText}
        question={question}
        initial={restored}
        backHref={savedId ? "/topics" : "/topics/new/questions"}
        backLabel={savedId ? "내 학습으로" : "질문 다시 고르기"}
        saved={savedId !== null}
        onAskFeedback={() => setAsking(true)}
        step={2}
        completeLabel="작성 완료하고 복습 예약"
        completeHint={`완료하면 AI 확인을 받을지 묻고, ${INTERVAL_DAYS[0]}일 뒤 복습이 예약돼요.`}
        save={(p: AttemptPayload) =>
          saveAttemptDraft({
            topicSavedAt: topic.savedAt,
            questionSavedAt: question.savedAt,
            answerText: p.answerText,
            answerDoc: p.answerDoc,
            scene: p.scene,
            materialOpened: p.materialOpened,
            textOnly: p.textOnly,
            savedAt: Date.now(),
          })
        }
        complete={(p: AttemptPayload) => {
          const studyId = createStudy(topic, question, p);
          if (!studyId) return false;
          // 저장소로 옮겼으니 초안은 지운다. 다음 새 학습이 빈 입력으로 시작한다.
          clearAttemptDraft();
          clearQuestionDraft();
          clearTopicDraft();
          setSavedId(studyId);
          setAsking(true);
          return true;
        }}
      />
      {savedId && asking && (
        <FeedbackRequestModal
          studyId={savedId}
          onClose={() => setAsking(false)}
          onLater={() => router.push("/topics")}
          onDone={() => {
            setAsking(false);
            router.push(`/feedback?study=${savedId}`);
          }}
        />
      )}
    </>
  );
}
