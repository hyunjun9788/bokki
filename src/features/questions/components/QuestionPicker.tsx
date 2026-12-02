"use client";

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
type Load = { state: "loading" } | { state: "ok"; items: Item[] } | { state: "needs_more_material" };

const NONE = "__none__";
const QUESTION_MAX_CHARS = 300;
const field =
  "w-full rounded-xl border border-line bg-white px-3 py-2 text-[14px] leading-5 text-ink placeholder:text-placeholder focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/30";
const ghostBtn =
  "rounded-lg px-2 py-1 text-[12px] font-semibold leading-4 text-muted hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-brand";

export function QuestionPicker() {
  const raw = useSyncExternalStore(subscribeTopicDraft, getTopicDraftSnapshot, getServerTopicDraftSnapshot);
  const draft = useMemo(() => parseTopicDraft(raw), [raw]);

  if (!draft) {
    return (
      <div className="flex flex-col items-start gap-3 rounded-2xl border border-line bg-white p-5">
        <p className="text-[14px] leading-5 text-muted">아직 입력한 주제가 없어요. 먼저 주제를 정해 주세요.</p>
        <Link
          href="/topics/new"
          className="rounded-full bg-brand px-5 py-2 text-[13px] font-semibold leading-5 text-white hover:bg-brand-900"
        >
          새 학습 시작
        </Link>
      </div>
    );
  }
  // 주제 초안이 바뀌면 상태를 새로 시작한다.
  return <Picker key={raw} draft={draft} />;
}

function Picker({ draft }: { draft: TopicDraft }) {
  const router = useRouter();
  const isMaterial = draft.mode === "material";

  const [load, setLoad] = useState<Load>({ state: "loading" });
  const [selected, setSelected] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const [ownText, setOwnText] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    suggestQuestions(draft).then((r) => {
      if (cancelled) return;
      setLoad(
        r.status === "ok"
          ? { state: "ok", items: r.questions.map((q) => ({ ...q, edited: false })) }
          : { state: "needs_more_material" },
      );
    });
    return () => {
      cancelled = true;
    };
  }, [draft]);

  const items = load.state === "ok" ? load.items : [];
  const setItems = (next: Item[]) => setLoad({ state: "ok", items: next });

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
      <p className="rounded-xl bg-warn-bg px-4 py-2 text-[12px] leading-[18px] text-warn-fg">
        개발 중이라 질문 제안은 AI가 아니라 임시 규칙으로 만든 예시예요.
      </p>

      <section className="flex flex-col gap-3" aria-labelledby="suggest-title">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="suggest-title" className="text-[16px] font-semibold leading-[22px] text-ink">
            제안하는 질문
          </h2>
          <span className="rounded-md bg-brand-50 px-2 py-0.5 text-[11px] font-medium leading-4 text-brand-900">
            {isMaterial ? "근거: 내 자료" : "근거: AI 일반 지식"}
          </span>
        </div>

        {load.state === "loading" && <p className="text-[13px] leading-5 text-muted">질문을 고르는 중이에요…</p>}

        {load.state === "needs_more_material" && (
          <div className="flex flex-col items-start gap-2 rounded-2xl border border-line bg-white p-4">
            <p className="text-[14px] leading-5 text-ink">자료만으로는 근거가 있는 질문을 만들기 어려워요.</p>
            <p className="text-[12px] leading-[18px] text-muted">
              근거 없는 질문은 만들지 않아요. 자료를 조금 더 붙여 넣거나, 아래에서 직접 질문을 쓰거나 질문 없이 시작할 수 있어요.
            </p>
            <Link href="/topics/new" className="text-[13px] font-semibold leading-5 text-brand hover:underline">
              자료 보충하러 가기
            </Link>
          </div>
        )}

        {!isMaterial && load.state === "ok" && (
          <p className="rounded-xl bg-surface-2 px-3 py-2 text-[12px] leading-[18px] text-muted">
            읽으신 책의 범위나 표현을 알 수 없어서, 교재 기준이 아닌 일반적인 개념·과정·관계를 묻는 질문이에요.
          </p>
        )}

        {items.length > 0 && (
          <ul className="flex flex-col gap-2" role="radiogroup" aria-labelledby="suggest-title">
            {items.map((q) => {
              const editing = editingId === q.id;
              const checked = selected === q.id;
              return (
                <li
                  key={q.id}
                  className={`flex flex-col gap-2 rounded-2xl border-2 bg-white p-4 ${checked ? "border-brand" : "border-line"}`}
                >
                  <div className="flex items-start gap-3">
                    <input
                      id={`q-${q.id}`}
                      type="radio"
                      name="question"
                      checked={checked}
                      onChange={() => setSelected(q.id)}
                      className="mt-1 size-4 shrink-0 accent-brand"
                    />
                    {editing ? (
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
                    ) : (
                      <div className="flex w-full flex-col gap-1.5">
                        <label htmlFor={`q-${q.id}`} className="cursor-pointer text-[14px] font-semibold leading-5 text-ink">
                          {q.text}
                        </label>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded-md bg-brand-50 px-2 py-0.5 text-[11px] font-medium leading-4 text-brand-900">
                            {q.source === "user" ? "내가 쓴 질문" : q.source === "ai_material" ? "근거: 내 자료" : "근거: AI 일반 지식"}
                          </span>
                          {q.edited && <span className="text-[11px] leading-4 text-muted">내가 고침</span>}
                        </div>
                        {q.evidenceExcerpt && (
                          <details className="rounded-xl bg-surface px-3 py-2">
                            <summary className="cursor-pointer text-[12px] font-semibold leading-4 text-muted">근거 발췌 보기</summary>
                            <p className="mt-1.5 text-[12px] leading-[18px] text-ink">“{q.evidenceExcerpt}”</p>
                          </details>
                        )}
                        <div className="flex gap-1">
                          <button type="button" onClick={() => startEdit(q)} className={ghostBtn}>
                            수정
                          </button>
                          <button type="button" onClick={() => remove(q.id)} className={ghostBtn}>
                            삭제
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}

      </section>

      <section className="flex flex-col gap-2 rounded-2xl border border-line bg-white p-4" aria-labelledby="own-title">
        <h2 id="own-title" className="text-[14px] font-semibold leading-5 text-ink">
          직접 질문 쓰기
        </h2>
        <label htmlFor="own-question" className="sr-only">
          직접 쓴 질문
        </label>
        <textarea
          id="own-question"
          value={ownText}
          maxLength={QUESTION_MAX_CHARS}
          rows={2}
          onChange={(e) => setOwnText(e.target.value)}
          placeholder="복습하고 싶은 질문을 직접 적어 주세요"
          className={`${field} resize-y`}
        />
        <div className="flex justify-end">
          <button
            type="button"
            onClick={addOwn}
            disabled={!ownText.trim() || load.state === "loading"}
            className="rounded-lg bg-brand-50 px-3 py-1.5 text-[12px] font-semibold leading-4 text-brand-900 hover:bg-chip disabled:opacity-40"
          >
            질문 추가
          </button>
        </div>
      </section>

      <label
        className={`flex cursor-pointer items-start gap-3 rounded-2xl border-2 bg-white p-4 ${selected === NONE ? "border-brand" : "border-line"}`}
      >
        <input
          type="radio"
          name="question"
          checked={selected === NONE}
          onChange={() => setSelected(NONE)}
          className="mt-1 size-4 shrink-0 accent-brand"
        />
        <span className="flex flex-col gap-0.5">
          <span className="text-[14px] font-semibold leading-5 text-ink">질문 없이 시작</span>
          <span className="text-[12px] leading-[18px] text-muted">정해진 질문 없이 자유롭게 설명해요.</span>
        </span>
      </label>

      {error && (
        <p role="alert" className="text-[12px] leading-[18px] text-bad-fg">
          {error}
        </p>
      )}

      <div className="flex items-center justify-between gap-3">
        <Link href="/topics/new" className="text-[13px] font-semibold leading-5 text-brand hover:underline">
          ← 주제 다시 입력하기
        </Link>
        <button
          type="button"
          onClick={start}
          disabled={!selected}
          className="rounded-full bg-brand px-6 py-2.5 text-[14px] font-semibold leading-5 tracking-[0.1px] text-white shadow-md hover:bg-brand-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-40"
        >
          설명 쓰러 가기
        </button>
      </div>
    </div>
  );
}
