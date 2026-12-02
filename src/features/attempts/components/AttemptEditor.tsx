"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import type { JSONContent } from "@tiptap/core";
import type { AnswerDoc, SceneSnapshot } from "@/features/attempts/attempt-draft";
import type { StudyQuestion, AttemptPayload } from "@/features/review/study-store";
import type { TopicMode } from "@/features/topics/topic-draft";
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
  /** 제목 옆에 붙는 표시(예: "3일 간격 복습") */
  tag?: string;
  completeLabel: string;
  completeHint: string;
  /** 자동 저장. 성공 여부를 돌려준다. */
  save: (payload: AttemptPayload) => boolean;
  /** 작성 완료. 성공 여부를 돌려준다(이동은 호출한 쪽이 한다). */
  complete: (payload: AttemptPayload) => boolean;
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
  tag,
  completeLabel,
  completeHint,
  save,
  complete,
}: AttemptEditorProps) {
  const isMaterial = mode === "material";

  const [answer, setAnswer] = useState(initial?.answerText ?? "");
  const [textOnly, setTextOnly] = useState(initial?.textOnly ?? false);
  const [materialOpened, setMaterialOpened] = useState(initial?.materialOpened ?? false);
  const [previousOpened, setPreviousOpened] = useState(initial?.previousAnswerOpened ?? false);
  const [showMaterial, setShowMaterial] = useState(false);
  const [showPrevious, setShowPrevious] = useState(false);
  const [tab, setTab] = useState<Tab>("draw");
  const [status, setStatus] = useState<SaveStatus>("saved");
  const [rev, setRev] = useState(0);
  const [completing, setCompleting] = useState(false);
  const [completeError, setCompleteError] = useState("");
  // 그림판을 (다시) 열 때 그릴 장면. 렌더링 중에 ref 를 읽지 않도록 상태로 따로 둔다.
  const [canvasInitial, setCanvasInitial] = useState<SceneSnapshot | null>(initial?.scene ?? null);
  const [drawingCount, setDrawingCount] = useState(initial?.scene?.elements.length ?? 0);

  // 에디터 문서는 입력할 때마다 상태로 올리지 않고 ref 에 둔다(저장할 때만 읽는다).
  const docRef = useRef<AnswerDoc | null>(initial?.answerDoc ?? null);
  // 에디터를 처음 만들 때 채울 내용. 이전 형식(순수 글자)으로 저장된 경우도 복원한다.
  const [initialDoc] = useState<JSONContent | null>(
    () => (initial?.answerDoc as JSONContent | null) ?? docFromPlainText(initial?.answerText ?? ""),
  );
  const sceneRef = useRef<SceneSnapshot | null>(initial?.scene ?? null);
  const sceneJsonRef = useRef<string>(JSON.stringify(initial?.scene ?? null));
  const latest = useRef({ answer, textOnly, materialOpened, previousOpened });
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    latest.current = { answer, textOnly, materialOpened, previousOpened };
  }, [answer, textOnly, materialOpened, previousOpened]);

  function buildPayload(): AttemptPayload {
    return {
      answerText: latest.current.answer,
      answerDoc: docRef.current,
      scene: sceneRef.current,
      textOnly: latest.current.textOnly,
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

  const canComplete = answer.trim().length > 0 || (!textOnly && drawingCount > 0);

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

  const statusChip =
    status === "saved"
      ? "bg-brand-50 text-brand-900"
      : status === "saving"
        ? "bg-chip text-muted"
        : "bg-bad-bg text-bad-fg";

  const basisLabel = isMaterial ? "근거: 내 자료" : "근거: AI 일반 지식";
  const chip = "shrink-0 rounded-md bg-brand-50 px-2 py-0.5 text-[11px] font-medium leading-4 text-brand-900";

  return (
    <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-4 px-4 py-4 md:px-6 md:py-6">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
          <Link href={backHref} className="shrink-0 text-[13px] font-semibold leading-5 text-brand hover:underline">
            {backLabel}
          </Link>
          <h1 className="truncate text-[18px] font-semibold leading-6 text-ink">{title}</h1>
          <span className={chip}>{basisLabel}</span>
          {tag && <span className={chip}>{tag}</span>}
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
          <div className="flex flex-col gap-2 rounded-2xl border border-line bg-white p-4">
            <button
              type="button"
              onClick={onComplete}
              disabled={!canComplete || completing}
              className="w-full rounded-lg bg-brand py-2.5 text-[14px] font-semibold leading-5 text-white hover:bg-brand-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-40"
            >
              {completing ? "저장하는 중…" : completeLabel}
            </button>
            {!canComplete && (
              <p className="text-center text-[12px] leading-[18px] text-muted">글이나 그림을 하나라도 남기면 완료할 수 있어요.</p>
            )}
            {completeError && (
              <p role="alert" className="text-[12px] leading-[18px] text-bad-fg">
                {completeError}
              </p>
            )}
            <p className="text-[12px] leading-[18px] text-muted">{completeHint}</p>
            <button
              type="button"
              disabled
              className="mt-1 w-full rounded-lg bg-brand-50 py-2 text-[13px] font-semibold leading-5 text-brand-900 opacity-60"
            >
              AI 확인받기 · 준비 중
            </button>
          </div>

          {isMaterial ? (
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
                {materialOpened ? "이번 시도에서 자료를 열어 봤다고 기록돼요." : "자료를 열면 열람 여부가 시도 기록에 표시돼요."}
              </p>
            </section>
          ) : (
            <p className="rounded-2xl border border-line bg-white p-4 text-[12px] leading-[18px] text-muted">
              교재 기준 평가가 아니에요. 확인이 필요한 내용은 제안으로 보여 드려요.
            </p>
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
                {previousOpened ? "이번 시도에서 이전 답을 열어 봤다고 기록돼요." : "이전 답을 열면 열람 여부가 시도 기록에 표시돼요."}
              </p>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
