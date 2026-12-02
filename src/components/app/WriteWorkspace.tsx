"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import type { JSONContent } from "@tiptap/core";
import { loadAttemptDraft, saveAttemptDraft, type AnswerDoc, type SceneSnapshot } from "@/lib/attempt-draft";
import { getQuestionDraftSnapshot, parseQuestionDraft, type QuestionDraft } from "@/lib/question-draft";
import { getTopicDraftSnapshot, parseTopicDraft, type TopicDraft } from "@/lib/topic-draft";
import ExcalidrawCanvas from "./ExcalidrawCanvas";
import { RichTextEditor, docFromPlainText } from "./RichTextEditor";

/** TODO: 기획서 5.1 — 입력 한도는 실제 비용과 성능을 확인해 정한다. 확정 전까지의 임시값. */
const ANSWER_MAX_CHARS = 3000;
const SAVE_DELAY_MS = 800;

type SaveStatus = "saved" | "saving" | "failed";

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
          href={!topic ? "/app/new" : "/app/new/questions"}
          className="rounded-full bg-brand px-5 py-2 text-[13px] font-semibold leading-5 text-white hover:bg-brand-900"
        >
          {!topic ? "새 학습 시작" : "질문 고르러 가기"}
        </Link>
      </div>
    );
  }
  return <Editor topic={topic} question={question} />;
}

type Tab = "draw" | "text";
const TABS: { id: Tab; label: string }[] = [
  { id: "draw", label: "그림" },
  { id: "text", label: "글" },
];

function Editor({ topic, question }: { topic: TopicDraft; question: QuestionDraft }) {
  const isMaterial = topic.mode === "material";

  const [restored] = useState(() => loadAttemptDraft(topic.savedAt, question.savedAt));
  const [answer, setAnswer] = useState(restored?.answerText ?? "");
  const [textOnly, setTextOnly] = useState(restored?.textOnly ?? false);
  const [materialOpened, setMaterialOpened] = useState(restored?.materialOpened ?? false);
  const [showMaterial, setShowMaterial] = useState(false);
  const [tab, setTab] = useState<Tab>("draw");
  const [status, setStatus] = useState<SaveStatus>("saved");
  const [rev, setRev] = useState(0);
  // 그림판을 (다시) 열 때 그릴 장면. 렌더링 중에 ref 를 읽지 않도록 상태로 따로 둔다.
  const [canvasInitial, setCanvasInitial] = useState<SceneSnapshot | null>(restored?.scene ?? null);

  // 에디터 문서는 입력할 때마다 상태로 올리지 않고 ref 에 둔다(저장할 때만 읽는다).
  const docRef = useRef<AnswerDoc | null>(restored?.answerDoc ?? null);
  // 에디터를 처음 만들 때 채울 내용. 이전 형식(순수 글자)으로 저장된 경우도 복원한다.
  const [initialDoc] = useState<JSONContent | null>(
    () => (restored?.answerDoc as JSONContent | null) ?? docFromPlainText(restored?.answerText ?? ""),
  );
  const sceneRef = useRef<SceneSnapshot | null>(restored?.scene ?? null);
  const sceneJsonRef = useRef<string>(JSON.stringify(restored?.scene ?? null));
  const latest = useRef({ answer, textOnly, materialOpened });
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    latest.current = { answer, textOnly, materialOpened };
  }, [answer, textOnly, materialOpened]);

  function persist(): boolean {
    const ok = saveAttemptDraft({
      topicSavedAt: topic.savedAt,
      questionSavedAt: question.savedAt,
      answerText: latest.current.answer,
      answerDoc: docRef.current,
      scene: sceneRef.current,
      materialOpened: latest.current.materialOpened,
      textOnly: latest.current.textOnly,
      savedAt: Date.now(),
    });
    setStatus(ok ? "saved" : "failed");
    return ok;
  }

  /** 입력이 바뀌면 '저장 중'으로 표시하고, 입력이 잠시 멈추면 저장한다. */
  function markDirty() {
    setStatus("saving");
    setRev((r) => r + 1);
  }

  useEffect(() => {
    if (rev === 0) return;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(persist, SAVE_DELAY_MS);
    return () => window.clearTimeout(timer.current);
    // persist 는 최신 값을 ref 로 읽으므로 rev 가 바뀔 때만 다시 예약하면 된다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rev]);

  function onSceneChange(scene: SceneSnapshot) {
    // 선택·이동·확대처럼 그림 내용이 같은 변화는 저장하지 않는다.
    const json = JSON.stringify(scene);
    if (json === sceneJsonRef.current) return;
    sceneJsonRef.current = json;
    sceneRef.current = scene;
    markDirty();
  }

  function openMaterial() {
    setShowMaterial(true);
    if (!materialOpened) {
      latest.current = { ...latest.current, materialOpened: true };
      setMaterialOpened(true);
      markDirty();
    }
  }

  /** 탭 목록에서 좌우 화살표로 그림/글을 바꾼다. */
  function onTabKey(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    const next: Tab = tab === "draw" ? "text" : "draw";
    setTab(next);
    document.getElementById(`tab-${next}`)?.focus();
  }

  const statusChip =
    status === "saved"
      ? "bg-brand-50 text-brand-900"
      : status === "saving"
        ? "bg-chip text-muted"
        : "bg-bad-bg text-bad-fg";

  const basisLabel = isMaterial ? "근거: 내 자료" : "근거: AI 일반 지식";

  return (
    <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-4 px-4 py-4 md:px-6 md:py-6">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-3">
          <Link href="/app/new/questions" className="shrink-0 text-[13px] font-semibold leading-5 text-brand hover:underline">
            ← 질문 다시 고르기
          </Link>
          <h1 className="truncate text-[18px] font-semibold leading-6 text-ink">{topic.title}</h1>
          <span className="shrink-0 rounded-md bg-brand-50 px-2 py-0.5 text-[11px] font-medium leading-4 text-brand-900">
            {basisLabel}
          </span>
        </div>
        <div className="flex items-center gap-2" aria-live="polite">
          <span className={`rounded-full px-3 py-1 text-[11px] font-medium leading-[14px] ${statusChip}`}>
            {status === "saved" && "이 기기에 자동 저장됨"}
            {status === "saving" && "저장 중…"}
            {status === "failed" && "저장하지 못했어요"}
          </span>
          {status === "failed" && (
            <button
              type="button"
              onClick={persist}
              className="rounded-lg px-2 py-1 text-[12px] font-semibold leading-4 text-brand hover:bg-brand-50"
            >
              다시 시도
            </button>
          )}
        </div>
      </header>

      <section className="flex flex-col gap-1.5 rounded-2xl border border-line bg-white p-4" aria-label="고른 질문">
        <p className="text-[11px] font-medium leading-4 text-muted">
          {question.source === "none" ? "질문 없이 자유 설명" : "질문"}
        </p>
        <p className="text-[16px] font-semibold leading-6 text-ink">
          {question.text || "배운 내용을 기억나는 대로 자유롭게 설명해 보세요."}
        </p>
      </section>

      <div className="flex flex-col gap-4">
        <section className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-4" aria-label="설명 작성">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div role="tablist" aria-label="작성 방식" className="flex gap-1 rounded-xl bg-surface-2 p-1" onKeyDown={onTabKey}>
              {TABS.map((t) => (
                <button
                  key={t.id}
                  id={`tab-${t.id}`}
                  type="button"
                  role="tab"
                  aria-selected={tab === t.id}
                  aria-controls={`panel-${t.id}`}
                  tabIndex={tab === t.id ? 0 : -1}
                  onClick={() => setTab(t.id)}
                  className={`rounded-lg px-4 py-1.5 text-[13px] font-semibold leading-5 focus-visible:outline-2 focus-visible:outline-brand ${
                    tab === t.id ? "bg-white text-brand-900 shadow-sm" : "text-muted hover:text-ink"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
            {tab === "draw" && (
              <label className="flex cursor-pointer items-center gap-2 text-[12px] leading-4 text-muted">
                <input
                  type="checkbox"
                  checked={textOnly}
                  onChange={(e) => {
                    latest.current = { ...latest.current, textOnly: e.target.checked };
                    // 그림판을 다시 켤 때는 지금까지 그린 장면으로 시작한다.
                    if (!e.target.checked) setCanvasInitial(sceneRef.current);
                    setTextOnly(e.target.checked);
                    markDirty();
                  }}
                  className="size-4 accent-brand"
                />
                그림 없이 글로만 설명할래요
              </label>
            )}
          </div>

          {/* 두 패널은 항상 마운트해 둔다(탭을 바꿔도 그림판의 되돌리기 기록과 글이 유지된다). */}
          <div role="tabpanel" id="panel-draw" aria-labelledby="tab-draw" hidden={tab !== "draw"}>
            {textOnly ? (
              <p className="rounded-xl bg-surface px-3 py-6 text-center text-[13px] leading-5 text-muted">
                그림판을 숨겼어요. 글 탭에서 글로만 설명해 주세요. 그린 그림은 지워지지 않고 다시 켜면 돌아와요.
              </p>
            ) : (
              <div className="h-[78dvh] min-h-[560px] max-h-[1000px] overflow-hidden rounded-xl border border-line">
                <ExcalidrawCanvas initial={canvasInitial} onSceneChange={onSceneChange} />
              </div>
            )}
          </div>

          <div role="tabpanel" id="panel-text" aria-labelledby="tab-text" hidden={tab !== "text"} className="flex flex-col gap-2">
            <RichTextEditor
              initialDoc={initialDoc}
              maxChars={ANSWER_MAX_CHARS}
              placeholder="기억나는 내용을 내 말로 적어 보세요"
              onChange={({ doc, text }) => {
                docRef.current = doc;
                latest.current = { ...latest.current, answer: text };
                setAnswer(text);
                markDirty();
              }}
            />
            <p className="text-right text-[11px] leading-4 text-muted tabular-nums">
              {answer.length.toLocaleString()} / {ANSWER_MAX_CHARS.toLocaleString()}자
            </p>
          </div>
        </section>

        <aside className="grid items-start gap-4 md:grid-cols-2">
          <div className="flex flex-col gap-1.5 rounded-2xl border border-line bg-white p-4">
            <button
              type="button"
              disabled
              className="w-full rounded-lg bg-brand py-2.5 text-[14px] font-semibold leading-5 text-white opacity-40"
            >
              AI 확인받기 · 준비 중
            </button>
            <p className="text-center text-[12px] leading-[18px] text-muted">
              AI 확인은 아직 준비 중이에요. 쓴 내용은 이 기기에 저장돼요.
            </p>
          </div>

          {isMaterial ? (
            <section className="flex flex-col gap-2 rounded-2xl border border-line bg-white p-4" aria-labelledby="material-title">
              <h2 id="material-title" className="text-[14px] font-semibold leading-5 text-ink">
                참고 자료
              </h2>
              {showMaterial ? (
                <>
                  <p className="max-h-72 overflow-y-auto whitespace-pre-wrap rounded-xl bg-surface px-3 py-2 text-[12px] leading-[18px] text-ink">
                    {topic.materialText}
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowMaterial(false)}
                    className="self-start rounded-lg px-2 py-1 text-[12px] font-semibold leading-4 text-muted hover:bg-surface-2"
                  >
                    다시 가리기
                  </button>
                </>
              ) : (
                <>
                  <p className="rounded-xl bg-surface px-3 py-6 text-center text-[12px] leading-[18px] text-muted">
                    자료는 기본적으로 가려져 있어요. 먼저 기억나는 대로 설명해 보세요.
                  </p>
                  <button
                    type="button"
                    onClick={openMaterial}
                    className="self-start rounded-lg bg-brand-50 px-3 py-1.5 text-[12px] font-semibold leading-4 text-brand-900 hover:bg-chip"
                  >
                    자료 열어 보기
                  </button>
                </>
              )}
              <p className="text-[11px] leading-4 text-muted">
                {materialOpened ? "이번 시도에서 자료를 열어 봤다고 기록돼요." : "자료를 열면 열람 여부가 시도 기록에 표시돼요."}
              </p>
            </section>
          ) : (
            <p className="rounded-2xl border border-line bg-white p-4 text-[12px] leading-[18px] text-muted">
              교재 기준 평가가 아니에요. 확인이 필요한 내용은 제안으로 보여 드려요.
            </p>
          )}
        </aside>
      </div>
    </div>
  );
}
