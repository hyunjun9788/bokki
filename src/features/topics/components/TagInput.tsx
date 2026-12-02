"use client";

import { useState, type ChangeEvent, type KeyboardEvent } from "react";
import { addTag, hasTag, TAG_MAX_CHARS, TAG_MAX_COUNT } from "@/features/topics/tags";

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

/**
 * 태그 입력. Enter 나 쉼표로 추가하고, 칩의 × 로 지운다. 여러 개를 붙일 수 있다.
 * 한글 입력 중(조합 중)의 Enter 는 글자 확정이므로 태그 추가로 쓰지 않는다.
 */
export function TagInput({
  id,
  tags,
  onChange,
  suggestions = [],
  describedBy,
}: {
  id: string;
  tags: string[];
  onChange: (next: string[]) => void;
  /** 이미 쓴 태그 중 눌러서 바로 붙일 후보 */
  suggestions?: string[];
  describedBy?: string;
}) {
  const [text, setText] = useState("");
  const full = tags.length >= TAG_MAX_COUNT;

  function commit(raw: string) {
    const next = addTag(tags, raw);
    if (next !== tags) onChange(next);
    setText("");
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.nativeEvent.isComposing) return;
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      commit(text);
    } else if (e.key === "Backspace" && text === "" && tags.length > 0) {
      onChange(tags.slice(0, -1));
    }
  }

  function onInput(e: ChangeEvent<HTMLInputElement>) {
    const v = e.target.value;
    if (!v.includes(",")) {
      setText(v);
      return;
    }
    // 붙여 넣기 등으로 쉼표가 섞여 들어온 경우: 쉼표마다 나눠 모두 추가한다.
    const parts = v.split(",");
    const rest = parts.pop() ?? "";
    onChange(parts.reduce(addTag, tags));
    setText(rest);
  }

  const remaining = suggestions.filter((s) => !hasTag(tags, s)).slice(0, 8);

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-line bg-white px-3 py-2 focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/30">
        {tags.map((t) => (
          <span key={t} className="inline-flex items-center gap-1 rounded-full bg-brand-50 py-1 pl-2.5 pr-1 text-[12px] font-medium leading-4 text-brand-900">
            {t}
            <button
              type="button"
              aria-label={`${t} 태그 삭제`}
              onClick={() => onChange(tags.filter((x) => x !== t))}
              className={`flex size-4 items-center justify-center rounded-full text-[13px] leading-none hover:bg-brand/15 ${focusRing}`}
            >
              ×
            </button>
          </span>
        ))}
        <input
          id={id}
          type="text"
          value={text}
          maxLength={TAG_MAX_CHARS + 1}
          disabled={full}
          onChange={onInput}
          onKeyDown={onKeyDown}
          onBlur={() => text.trim() && commit(text)}
          placeholder={full ? "" : tags.length === 0 ? "태그를 입력해 주세요" : "태그 추가"}
          aria-describedby={describedBy}
          className="min-w-[8rem] flex-1 bg-transparent py-1 text-[14px] leading-5 text-ink placeholder:text-placeholder focus:outline-none disabled:cursor-not-allowed"
        />
      </div>

      {/* 글자 수·개수 안내는 입력 중이거나 가득 찼을 때만 보여 준다. */}
      <p role="status" className="min-h-0 text-[12px] leading-[18px] text-muted empty:hidden">
        {full ? `태그는 최대 ${TAG_MAX_COUNT}개까지 붙일 수 있어요.` : text ? `${tags.length}/${TAG_MAX_COUNT} · 한 태그는 ${TAG_MAX_CHARS}자까지예요.` : ""}
      </p>

      {remaining.length > 0 && !full && (
        <div className="flex flex-wrap items-center gap-1.5" aria-label="최근 사용한 태그">
          <span className="text-[12px] leading-4 text-muted">최근 사용한 태그</span>
          {remaining.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => commit(s)}
              className={`rounded-full border border-line bg-white px-2.5 py-1 text-[12px] font-medium leading-4 text-muted hover:bg-surface-2 ${focusRing}`}
            >
              + {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
