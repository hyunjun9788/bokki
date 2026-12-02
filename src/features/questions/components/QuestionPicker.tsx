"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { saveQuestionDraft } from "@/features/questions/question-draft";
import { suggestQuestions, type SuggestedQuestion } from "@/features/questions/question-suggester";
import {
  getServerTopicDraftSnapshot,
  getTopicDraftSnapshot,
  parseTopicDraft,
  subscribeTopicDraft,
  type TopicDraft,
} from "@/features/topics/topic-draft";

type Item = SuggestedQuestion & { edited: boolean };
type Load =
  | { state: "loading" }
  | { state: "ok"; items: Item[]; isMock: boolean }
  | { state: "insufficient"; reason: string }
  | { state: "error"; message: string };

const NONE = "__none__";
const QUESTION_MAX_CHARS = 300;
const field =
  "w-full rounded-xl border border-line bg-white px-3 py-2 text-[14px] leading-5 text-ink placeholder:text-placeholder focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/30";
const ghostBtn =
  "rounded-lg px-2 py-1 text-[12px] font-semibold leading-4 text-muted hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-brand";
const iconBtn =
  "grid size-8 shrink-0 place-items-center rounded-xl hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-brand";

/** 선택 상태에 따라 테두리만 바뀌는 라디오 카드. 선택하면 2px 보라 테두리. */
function cardClass(checked: boolean, tone: "white" | "soft" = "white") {
  const bg = tone === "soft" ? "bg-surface-2" : "bg-white";
  return `flex gap-2 rounded-2xl ${bg} ${
    checked ? "border-2 border-brand p-[18px]" : "border border-line p-[17px]"
  }`;
}

/** 라디오 입력(sr-only) 뒤에 오는 시각용 동그라미. */
function RadioDot({ checked, className = "" }: { checked: boolean; className?: string }) {
  return (
    <span
      aria-hidden
      className={`grid size-5 shrink-0 place-items-center rounded-full peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand ${
        checked ? "border-2 border-brand" : "border border-muted"
      } ${className}`}
    >
      {checked && <span className="size-2.5 rounded-full bg-brand" />}
    </span>
  );
}

function StartButton({ onClick, disabled, className = "" }: { onClick: () => void; disabled: boolean; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-1 rounded-full bg-brand px-6 py-2 text-[14px] font-semibold leading-5 tracking-[0.1px] text-white hover:bg-brand-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-40 ${className}`}
    >
      복기 시작하기
      <Image src="/question-picker/arrow-right-16.svg" alt="" width={16} height={16} />
    </button>
  );
}

export function QuestionPicker() {
  const raw = useSyncExternalStore(subscribeTopicDraft, getTopicDraftSnapshot, getServerTopicDraftSnapshot);
  const draft = useMemo(() => parseTopicDraft(raw), [raw]);

  // 주제가 없을 때의 안내는 위쪽 주제 카드(DraftSummary)가 이미 보여 준다.
  if (!draft) return null;
  // 주제 초안이 바뀌면 상태를 새로 시작한다.
  return <Picker key={raw} draft={draft} />;
}

function Picker({ draft }: { draft: TopicDraft }) {
  const router = useRouter();
  const isMaterial = draft.mode === "material";

  const [load, setLoad] = useState<Load>({ state: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const [ownText, setOwnText] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const ctrl = new AbortController();
    suggestQuestions(draft, ctrl.signal)
      .then((r) => {
        if (r.status === "ok") {
          setLoad({ state: "ok", items: r.questions.map((q) => ({ ...q, edited: false })), isMock: r.modelId.startsWith("mock") });
          // 첫 번째 추천 질문을 기본으로 선택해 둔다(바꾸거나 다른 방식을 고를 수 있다).
          setSelected((prev) => prev ?? r.questions[0]?.id ?? null);
        } else if (r.status === "insufficient") setLoad({ state: "insufficient", reason: r.reason });
        else setLoad({ state: "error", message: r.message });
      })
      .catch(() => {
        // 화면을 떠나며 취소된 요청이다.
      });
    return () => ctrl.abort();
  }, [draft, attempt]);

  function retry() {
    setLoad({ state: "loading" });
    setAttempt((n) => n + 1);
  }

  const items = load.state === "ok" ? load.items : [];
  const isMock = load.state === "ok" && load.isMock;
  const setItems = (next: Item[]) => setLoad({ state: "ok", items: next, isMock });

  function startEdit(q: Item) {
    setEditingId(q.id);
    setEditText(q.text);
  }
  function saveEdit(id: string) {
    const text = editText.trim();
    if (!text) return;
    setItems(items.map((q) => (q.id === id ? { ...q, text, edited: q.source !== "user" } : q)));
    setEditingId(null);
  }
  function remove(id: string) {
    setItems(items.filter((q) => q.id !== id));
    if (selected === id) setSelected(null);
    if (editingId === id) setEditingId(null);
  }
  function addOwn() {
    const text = ownText.trim();
    if (!text) return;
    const id = `u${Date.now()}`;
    setItems([...items, { id, text, source: "user", evidenceExcerpt: null, edited: false }]);
    setSelected(id);
    setOwnText("");
  }
  function start() {
    const q = items.find((i) => i.id === selected);
    const ok = saveQuestionDraft(
      selected === NONE || !q
        ? { text: "", source: "none", evidenceExcerpt: null, edited: false, savedAt: Date.now() }
        : { text: q.text, source: q.source, evidenceExcerpt: q.evidenceExcerpt, edited: q.edited, savedAt: Date.now() },
    );
    if (!ok) {
      setError("선택한 질문을 저장하지 못했어요. 잠시 뒤 다시 시도해 주세요.");
      return;
    }
    router.push("/topics/new/write");
  }

  return (
    <div className="flex flex-col gap-6">
      {isMock && (
        <p className="rounded-xl bg-warn-bg px-4 py-2 text-[12px] leading-[18px] text-warn-fg">
          AI 연결 전이라 질문 제안은 임시 규칙으로 만든 예시예요.
        </p>
      )}

      <section className="flex flex-col gap-2" aria-labelledby="suggest-title">
        {/* 모바일 시안에는 이 제목 줄이 없어 화면에서만 감추고 스크린리더용으로 남긴다. */}
        <div className="flex items-center justify-between gap-2 max-md:sr-only">
          <h2 id="suggest-title" className="text-[16px] font-semibold leading-[22px] text-ink">
            추천 복습 질문
          </h2>
          <p className="text-[12px] leading-[18px] tracking-[0.1px] text-muted">공부한 내용을 얼마나 이해했는지 확인해 보세요.</p>
        </div>

        {load.state === "loading" && <p role="status" className="text-[13px] leading-5 text-muted">질문을 만드는 중이에요…</p>}

        {load.state === "insufficient" && (
          <div className="flex flex-col items-start gap-2 rounded-2xl border border-line bg-white p-4">
            <p className="text-[14px] leading-5 text-ink">{load.reason}</p>
            <p className="text-[12px] leading-[18px] text-muted">
              근거 없는 질문은 만들지 않아요. {isMaterial ? "자료를 보충하거나, " : "주제를 고치거나, "}나만의 질문을 만들거나 자유롭게 복기할 수 있어요.
            </p>
            <Link href="/topics/new" className="text-[13px] font-semibold leading-5 text-brand hover:underline">
              {isMaterial ? "자료 보충하러 가기" : "주제 고치러 가기"}
            </Link>
          </div>
        )}

        {load.state === "error" && (
          <div role="alert" className="flex flex-col items-start gap-2 rounded-2xl border border-line bg-white p-4">
            <p className="text-[14px] leading-5 text-ink">{load.message}</p>
            <button type="button" onClick={retry} className="rounded-lg bg-brand-50 px-3 py-1.5 text-[12px] font-semibold leading-4 text-brand-900 hover:bg-chip">
              다시 시도
            </button>
          </div>
        )}

        <div role="radiogroup" aria-labelledby="suggest-title" className="flex flex-col gap-1">
          {items.map((q) => {
            const editing = editingId === q.id;
            const checked = selected === q.id;
            return (
              <div key={q.id} onClick={() => !editing && setSelected(q.id)} className={`${cardClass(checked)} items-center justify-between`}>
                {editing ? (
                  <div className="flex min-w-0 flex-1 items-start gap-2">
                    <RadioDot checked={checked} className="mt-0.5" />
                    <div className="flex w-full flex-col gap-2">
                      <label htmlFor={`edit-${q.id}`} className="sr-only">
                        질문 수정
                      </label>
                      <textarea
                        id={`edit-${q.id}`}
                        value={editText}
                        maxLength={QUESTION_MAX_CHARS}
                        rows={3}
                        onChange={(e) => setEditText(e.target.value)}
                        className={`${field} resize-y`}
                      />
                      <div className="flex gap-1">
                        <button type="button" onClick={() => saveEdit(q.id)} disabled={!editText.trim()} className={`${ghostBtn} text-brand disabled:opacity-40`}>
                          저장
                        </button>
                        <button type="button" onClick={() => setEditingId(null)} className={ghostBtn}>
                          취소
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex min-w-0 flex-1 items-start gap-2">
                      <input
                        id={`q-${q.id}`}
                        type="radio"
                        name="question"
                        checked={checked}
                        onChange={() => setSelected(q.id)}
                        className="peer sr-only"
                      />
                      <RadioDot checked={checked} className="mt-0.5" />
                      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                        <label htmlFor={`q-${q.id}`} className="cursor-pointer text-[14px] leading-5 text-ink md:text-[16px] md:leading-6">
                          {q.text}
                        </label>
                        {(q.source === "user" || q.edited) && (
                          <div className="flex flex-wrap items-center gap-1.5">
                            {q.source === "user" && (
                              <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-medium leading-4 text-brand-900">
                                내가 만든 질문
                              </span>
                            )}
                            {q.edited && <span className="text-[11px] leading-4 text-muted">내가 고침</span>}
                          </div>
                        )}
                        {q.evidenceExcerpt && (
                          <details className="rounded-xl bg-surface px-3 py-2" onClick={(e) => e.stopPropagation()}>
                            <summary className="cursor-pointer text-[12px] font-semibold leading-4 text-muted">근거 발췌 보기</summary>
                            <p className="mt-1.5 text-[12px] leading-[18px] text-ink">“{q.evidenceExcerpt}”</p>
                          </details>
                        )}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          startEdit(q);
                        }}
                        className={iconBtn}
                        aria-label="질문 수정"
                        title="수정"
                      >
                        <Image src="/question-picker/edit-16.svg" alt="" width={16} height={16} />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          remove(q.id);
                        }}
                        className={iconBtn}
                        aria-label="질문 삭제"
                        title="삭제"
                      >
                        <Image src="/question-picker/trash-16.svg" alt="" width={16} height={16} />
                      </button>
                    </div>
                  </>
                )}
              </div>
            );
          })}

          <label className={`cursor-pointer ${cardClass(selected === NONE, "soft")} items-start md:items-center`}>
            <input
              type="radio"
              name="question"
              checked={selected === NONE}
              onChange={() => setSelected(NONE)}
              className="peer sr-only"
            />
            <RadioDot checked={selected === NONE} className="mt-0.5 md:mt-0" />
            <span className="flex flex-col">
              <span className="text-[14px] font-semibold leading-5 tracking-[0.1px] text-ink md:text-[16px] md:leading-[22px] md:tracking-normal">
                자유롭게 복기하기
              </span>
              <span className="text-[12px] leading-[18px] tracking-[0.1px] text-muted">기억나는 내용을 자유롭게 글이나 그림으로 표현해 보세요.</span>
            </span>
          </label>
        </div>
      </section>

      <form
        aria-labelledby="own-title"
        onSubmit={(e) => {
          e.preventDefault();
          addOwn();
        }}
        className="flex flex-col gap-1 rounded-2xl border border-line bg-white p-[17px]"
      >
        <h2 id="own-title" className="text-[12px] font-semibold leading-4 tracking-[0.2px] text-ink">
          나만의 질문 만들기
        </h2>
        <div className="flex items-center gap-1 md:gap-2">
          <label htmlFor="own-question" className="sr-only">
            나만의 질문
          </label>
          <input
            id="own-question"
            type="text"
            value={ownText}
            maxLength={QUESTION_MAX_CHARS}
            onChange={(e) => setOwnText(e.target.value)}
            placeholder="어떤 질문에 답해 보고 싶나요?"
            className="min-w-px flex-1 rounded-xl border border-line bg-surface px-[9px] py-[7px] text-[14px] leading-5 text-ink placeholder:text-muted focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/30 md:px-[17px]"
          />
          <button
            type="submit"
            disabled={!ownText.trim() || load.state === "loading"}
            className="shrink-0 rounded-xl bg-brand-50 px-4 py-1.5 text-[12px] font-semibold leading-4 tracking-[0.2px] text-brand-900 hover:bg-chip focus-visible:outline-2 focus-visible:outline-brand disabled:opacity-40 md:text-[14px] md:leading-5 md:tracking-[0.1px]"
          >
            질문 추가하기
          </button>
        </div>
      </form>

      {error && (
        <p role="alert" className="text-[12px] leading-[18px] text-bad-fg">
          {error}
        </p>
      )}

      {/* 하단 액션 바. 모바일의 시작 버튼은 아래 고정 바에 있다. */}
      <div className="flex items-center justify-between pt-4">
        <Link
          href="/topics/new"
          className="inline-flex items-center gap-1 rounded-lg text-[14px] font-semibold leading-5 tracking-[0.1px] text-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          <Image src="/question-picker/arrow-left-16.svg" alt="" width={16} height={16} />
          이전 단계
        </Link>
        <StartButton onClick={start} disabled={!selected} className="max-md:hidden" />
      </div>

      {/* 모바일: 화면 아래에 고정된 버튼 */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white px-4 pb-[max(8px,env(safe-area-inset-bottom))] pt-[9px] md:hidden">
        <StartButton onClick={start} disabled={!selected} className="w-full" />
      </div>
    </div>
  );
}
