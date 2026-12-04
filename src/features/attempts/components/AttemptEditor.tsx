"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import type { JSONContent } from "@tiptap/core";
import type { AnswerDoc, SceneSnapshot } from "@/features/attempts/attempt-draft";
import type { StudyQuestion, AttemptPayload } from "@/features/review/study-store";
import type { TopicMode } from "@/features/topics/topic-draft";
import { FlowSteps } from "@/shared/ui/FlowSteps";
import ExcalidrawCanvas from "./ExcalidrawCanvas";
import { RichTextEditor, docFromPlainText } from "./RichTextEditor";

/** TODO: 기획서 5.1 — 입력 한도는 실제 비용과 성능을 확인해 정한다. 확정 전까지의 임시값. */
const ANSWER_MAX_CHARS = 3000;
const SAVE_DELAY_MS = 800;

type SaveStatus = "saved" | "saving" | "failed";
type Tab = "draw" | "text";
const TABS: { id: Tab; label: string }[] = [
  { id: "draw", label: "그림" },
  { id: "text", label: "글" },
];

export type AttemptEditorProps = {
  title: string;
  mode: TopicMode;
  materialText: string;
  question: Pick<StudyQuestion, "text" | "source">;
  /** 이어서 쓸 내용(자동 저장본). 없으면 빈 상태로 시작한다. */
  initial: Partial<AttemptPayload> | null;
  /** 재복습일 때만: 이전 답. 기본으로 가리고, 열면 기록한다(기획서 5.4). */
  previousAnswer?: { text: string; hadDrawing: boolean } | null;
  backHref: string;
  backLabel: string;
  /** 제목 위 진행 표시에서 강조할 단계(0부터). 작성 2, 다시 복습 4. */
  step: 2 | 4;
  /** 제목 옆에 붙는 표시(예: "3일 간격 복습") */
  tag?: string;
  completeLabel: string;
  completeHint: string;
  /** 자동 저장. 성공 여부를 돌려준다. */
  save: (payload: AttemptPayload) => boolean;
  /** 작성 완료. 성공 여부를 돌려준다(이동은 호출한 쪽이 한다). */
  complete: (payload: AttemptPayload) => boolean;
  /** 이미 저장한 시도. 편집을 잠그고, 완료 버튼 대신 피드백 요청 팝업을 다시 여는 버튼을 보여준다. */
  saved?: boolean;
  onAskFeedback?: () => void;
};

export default function AttemptEditor({
  title,
  mode,
  materialText,
  question,
  initial,
  previousAnswer = null,
  backHref,
  backLabel,
  step,
  tag,
  completeLabel,
  completeHint,
  save,
  complete,
  saved = false,
  onAskFeedback,
}: AttemptEditorProps) {
  const isMaterial = mode === "material";

  const [answer, setAnswer] = useState(initial?.answerText ?? "");
  const [materialOpened, setMaterialOpened] = useState(initial?.materialOpened ?? false);
  const [previousOpened, setPreviousOpened] = useState(initial?.previousAnswerOpened ?? false);
  const [showMaterial, setShowMaterial] = useState(false);
  const [showPrevious, setShowPrevious] = useState(false);
  const [tab, setTab] = useState<Tab>("text");
  // 그림판은 처음 열 때 만든다. 숨긴 상태(크기 0)로 만들면 저장해 둔 그림의 위치를 맞추지 못한다.
  const [drawOpened, setDrawOpened] = useState(false);
  if (tab === "draw" && !drawOpened) setDrawOpened(true);
  const [status, setStatus] = useState<SaveStatus>("saved");
  const [rev, setRev] = useState(0);
  const [completing, setCompleting] = useState(false);
  const [completeError, setCompleteError] = useState("");
  // 그림판을 처음 열 때 그릴 장면. 렌더링 중에 ref 를 읽지 않도록 상태로 따로 둔다.
  const [canvasInitial] = useState<SceneSnapshot | null>(initial?.scene ?? null);
  const [drawingCount, setDrawingCount] = useState(initial?.scene?.elements.length ?? 0);

  // 에디터 문서는 입력할 때마다 상태로 올리지 않고 ref 에 둔다(저장할 때만 읽는다).
  const docRef = useRef<AnswerDoc | null>(initial?.answerDoc ?? null);
  // 에디터를 처음 만들 때 채울 내용. 이전 형식(순수 글자)으로 저장된 경우도 복원한다.
  const [initialDoc] = useState<JSONContent | null>(
    () => (initial?.answerDoc as JSONContent | null) ?? docFromPlainText(initial?.answerText ?? ""),
  );
  const sceneRef = useRef<SceneSnapshot | null>(initial?.scene ?? null);
  const sceneJsonRef = useRef<string>(JSON.stringify(initial?.scene ?? null));
  const latest = useRef({ answer, materialOpened, previousOpened });
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    latest.current = { answer, materialOpened, previousOpened };
  }, [answer, materialOpened, previousOpened]);

  function buildPayload(): AttemptPayload {
    return {
      answerText: latest.current.answer,
      answerDoc: docRef.current,
      scene: sceneRef.current,
      // 글/그림은 탭으로 고른다. 그린 것은 항상 함께 저장한다(저장 형식의 필드는 이전 기록 때문에 남긴다).
      textOnly: false,
      materialOpened: latest.current.materialOpened,
      previousAnswerOpened: latest.current.previousOpened,
    };
  }

  function persist(): boolean {
    const ok = save(buildPayload());
    setStatus(ok ? "saved" : "failed");
    return ok;
  }

  /** 입력이 바뀌면 '저장 중'으로 표시하고, 입력이 잠시 멈추면 저장한다. */
  function markDirty() {
    // 저장을 마친 뒤의 변화(자료 열람 등)로 초안이 다시 생기지 않게 한다.
    if (saved) return;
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
    setDrawingCount(scene.elements.length);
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

  function openPrevious() {
    setShowPrevious(true);
    if (!previousOpened) {
      latest.current = { ...latest.current, previousOpened: true };
      setPreviousOpened(true);
      markDirty();
    }
  }

  const canComplete = answer.trim().length > 0 || drawingCount > 0;

  function onComplete() {
    // 중복 제출을 막는다. 성공하면 호출한 쪽이 화면을 옮긴다.
    if (completing || !canComplete) return;
    window.clearTimeout(timer.current);
    setCompleting(true);
    setCompleteError("");
    if (!complete(buildPayload())) {
      setCompleting(false);
      setCompleteError("저장하지 못했어요. 그림이 너무 크면 일부를 지우고 다시 시도해 주세요. 쓴 내용은 그대로 남아 있어요.");
    }
  }

  /** 탭 목록에서 좌우 화살표로 그림/글을 바꾼다. */
  function onTabKey(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    const next: Tab = tab === "draw" ? "text" : "draw";
    setTab(next);
    document.getElementById(`tab-${next}`)?.focus();
  }

  const basisLabel = isMaterial ? "내 자료 기반" : "AI 지식 기반";
  const chip = "shrink-0 rounded-full bg-brand-50 px-2 py-1 text-[11px] font-medium leading-4 text-brand-900";
  const statusLabel = saved ? "저장 완료" : status === "saved" ? "이 기기에 자동 저장됨" : status === "saving" ? "저장 중…" : "저장하지 못했어요";
  const count = `${answer.length.toLocaleString()} / ${ANSWER_MAX_CHARS.toLocaleString()}자`;
  const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

  return (
    <>
      <div className="mx-auto flex w-full max-w-[1152px] flex-col gap-4 px-4 pb-36 pt-4 md:px-6 md:pb-28 md:pt-6">
        <FlowSteps current={step} />
        <div className="flex items-center justify-between gap-3">
          <Link href={backHref} className={`flex shrink-0 items-center gap-1 rounded-lg text-[14px] font-semibold leading-5 text-muted hover:text-ink ${focusRing}`}>
            <Image src="/write/back-18.svg" alt="" width={18} height={18} />
            {backLabel}
          </Link>
          <div className="flex items-center gap-1">
            <div
              aria-live="polite"
              className={`flex items-center gap-1 rounded-full border px-2 py-1 ${status === "failed" ? "border-bad-fg bg-bad-bg text-bad-fg" : "border-line bg-white text-muted"}`}
            >
              <Image src="/write/saved-14.svg" alt="" width={14} height={14} className={status === "saved" ? "" : "opacity-40"} />
              <span className="text-[11px] font-medium leading-4">{statusLabel}</span>
            </div>
            {status === "failed" && (
              <button type="button" onClick={persist} className="rounded-lg px-2 py-1 text-[12px] font-semibold leading-4 text-brand hover:bg-brand-50">
                다시 시도
              </button>
            )}
          </div>
        </div>

        <section className="flex items-center justify-between gap-4 rounded-2xl border border-line bg-white p-4 md:px-6" aria-label="고른 질문">
          <div className="flex min-w-0 flex-col gap-2 md:gap-1">
            <div className="flex flex-wrap items-center gap-1">
              <h1 className="mr-1 text-[16px] font-semibold leading-[22px] text-ink max-md:order-last max-md:basis-full max-md:pt-1 md:text-[18px] md:leading-6">{title}</h1>
              <span className={chip}>{basisLabel}</span>
              {tag && <span className={chip}>{tag}</span>}
            </div>
            <p className="text-[14px] leading-[22.75px] text-ink md:text-[16px] md:leading-6">
              {question.text || "배운 내용을 기억나는 대로 자유롭게 설명해 보세요."}
            </p>
          </div>
          <Image src="/write/mascot.png" alt="" width={56} height={61} className="hidden shrink-0 object-contain md:block" />
        </section>

        <section className="overflow-hidden rounded-2xl border border-line bg-white" aria-label="설명 작성">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface-2 px-4 py-1 md:px-6 md:py-2">
            <div role="tablist" aria-label="작성 방식" className="flex gap-1 rounded-xl border border-line bg-surface p-1" onKeyDown={onTabKey}>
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
                  className={`flex items-center gap-1 rounded-md border px-2 py-1 text-[12px] font-semibold leading-4 focus-visible:outline-2 focus-visible:outline-brand md:px-4 ${
                    tab === t.id ? "border-line bg-white text-ink" : "border-transparent text-muted hover:text-ink"
                  }`}
                >
                  <Image src={`/write/${t.id}-16.svg`} alt="" width={16} height={16} />
                  {t.label}
                </button>
              ))}
            </div>
            {tab === "text" && (
              <>
                <p className="hidden text-[12px] leading-[18px] text-muted md:block">참고 자료 없이 기억나는 대로 자유롭게 적어 보세요</p>
                <p className="text-[11px] font-medium leading-4 text-muted tabular-nums md:hidden">{count}</p>
              </>
            )}
          </div>

          {/* 두 패널은 항상 마운트해 둔다(탭을 바꿔도 그림판의 되돌리기 기록과 글이 유지된다). */}
          <div role="tabpanel" id="panel-draw" aria-labelledby="tab-draw" hidden={tab !== "draw"}>
            {drawOpened && (
              <div className="h-[calc(100dvh-220px)] min-h-[440px] max-h-[900px] scroll-mb-24 overflow-hidden">
                <ExcalidrawCanvas readOnly={saved} initial={canvasInitial} onSceneChange={onSceneChange} />
              </div>
            )}
          </div>

          <div role="tabpanel" id="panel-text" aria-labelledby="tab-text" hidden={tab !== "text"}>
            <RichTextEditor
              readOnly={saved}
              initialDoc={initialDoc}
              maxChars={ANSWER_MAX_CHARS}
              placeholder="기억나는 내용을 내 말로 적어 보세요"
              onChange={({ doc, text }) => {
                docRef.current = doc;
                latest.current = { ...latest.current, answer: text };
                setAnswer(text);
                markDirty();
              }}
              footer={
                <div className="mx-8 hidden items-center justify-between gap-2 border-t border-line pb-4 pt-2 md:flex">
                  <p className="text-[12px] leading-[18px] text-muted">그림 탭에서 도식을 추가해도 함께 저장돼요</p>
                  <p className="text-[11px] font-medium leading-4 text-muted tabular-nums">{count}</p>
                </div>
              }
            />
          </div>
        </section>

        {(isMaterial || previousAnswer) && (
        <aside className="grid items-start gap-4 md:grid-cols-2">
          {isMaterial && (
            <section className="flex flex-col gap-2 rounded-2xl border border-line bg-white p-4" aria-labelledby="material-title">
              <h2 id="material-title" className="text-[14px] font-semibold leading-5 text-ink">
                참고 자료
              </h2>
              {showMaterial ? (
                <>
                  <p className="max-h-72 overflow-y-auto whitespace-pre-wrap rounded-xl bg-surface px-3 py-2 text-[12px] leading-[18px] text-ink">
                    {materialText}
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
                {saved ? "저장한 뒤의 열람은 기록하지 않아요." : materialOpened ? "이번 시도에서 자료를 열어 봤다고 기록돼요." : "자료를 열면 열람 여부가 시도 기록에 표시돼요."}
              </p>
            </section>
          )}

          {previousAnswer && (
            <section className="flex flex-col gap-2 rounded-2xl border border-line bg-white p-4 md:col-span-2" aria-labelledby="previous-title">
              <h2 id="previous-title" className="text-[14px] font-semibold leading-5 text-ink">
                이전 답
              </h2>
              {showPrevious ? (
                <>
                  <p className="max-h-72 overflow-y-auto whitespace-pre-wrap rounded-xl bg-surface px-3 py-2 text-[13px] leading-5 text-ink">
                    {previousAnswer.text || "이전 답에는 글이 없어요."}
                  </p>
                  {previousAnswer.hadDrawing && (
                    <p className="text-[12px] leading-[18px] text-muted">이전에는 그림도 그렸어요. 그림 미리보기는 아직 준비 중이에요.</p>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowPrevious(false)}
                    className="self-start rounded-lg px-2 py-1 text-[12px] font-semibold leading-4 text-muted hover:bg-surface-2"
                  >
                    다시 가리기
                  </button>
                </>
              ) : (
                <>
                  <p className="rounded-xl bg-surface px-3 py-6 text-center text-[12px] leading-[18px] text-muted">
                    이전 답은 가려져 있어요. 먼저 기억나는 대로 새로 설명해 보세요.
                  </p>
                  <button
                    type="button"
                    onClick={openPrevious}
                    className="self-start rounded-lg bg-brand-50 px-3 py-1.5 text-[12px] font-semibold leading-4 text-brand-900 hover:bg-chip"
                  >
                    이전 답 열어 보기
                  </button>
                </>
              )}
              <p className="text-[11px] leading-4 text-muted">
                {saved ? "저장한 뒤의 열람은 기록하지 않아요." : previousOpened ? "이번 시도에서 이전 답을 열어 봤다고 기록돼요." : "이전 답을 열면 열람 여부가 시도 기록에 표시돼요."}
              </p>
            </section>
          )}
        </aside>
        )}

        <p className="px-1 text-[12px] leading-[18px] text-muted md:hidden">{isMaterial && "내 자료를 기준으로 확인해요. "}확인이 필요한 내용은 AI 확인 화면에서 제안으로 보여 드려요.</p>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white px-4 pb-[max(8px,env(safe-area-inset-bottom))] pt-2 md:px-6">
        <div className="mx-auto flex w-full max-w-[1104px] flex-col gap-1 md:flex-row md:items-center md:justify-between md:gap-4">
          <div className="order-last text-center text-[12px] leading-[18px] md:order-first md:text-left">
            {completeError ? (
              <p role="alert" className="text-bad-fg">
                {completeError}
              </p>
            ) : (
              <>
                <p className="text-muted md:text-ink">
                  {saved ? "저장했어요. 저장한 답은 고칠 수 없어요." : canComplete ? completeHint : "글이나 그림을 하나라도 남기면 완료할 수 있어요."}
                </p>
                <p className="hidden text-muted md:block">{isMaterial && "내 자료를 기준으로 확인해요. "}복습 간격은 홈에서 바꿀 수 있어요.</p>
              </>
            )}
          </div>
          <button
            type="button"
            onClick={saved ? onAskFeedback : onComplete}
            disabled={!saved && (!canComplete || completing)}
            className={`flex shrink-0 items-center justify-center gap-1 rounded-full bg-brand px-8 py-2 text-[14px] font-semibold leading-5 text-white hover:bg-brand-900 disabled:cursor-not-allowed disabled:opacity-40 ${focusRing}`}
          >
            <Image src="/write/done-16.svg" alt="" width={16} height={16} />
            {saved ? "AI 피드백 받기" : completing ? "저장하는 중…" : completeLabel}
          </button>
        </div>
      </div>
    </>
  );
}
