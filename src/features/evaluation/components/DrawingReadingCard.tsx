"use client";

import { useState } from "react";
import type { SceneSnapshot } from "@/features/attempts/attempt-draft";
import { DrawingPreview } from "@/features/evaluation/components/DrawingPreview";
import { EVAL_DRAWING_CORRECTION_MAX_CHARS, type DrawingReading } from "@/features/evaluation/types";

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

/** AI 가 그림에서 읽은 내용. 평가 항목보다 먼저 보여 주고, 잘못 읽었으면 고쳐서 다시 확인한다(기획서 5.3). */
export function DrawingReadingCard({
  scene,
  reading,
  busy,
  error,
  onCorrect,
}: {
  scene: SceneSnapshot | null;
  reading: DrawingReading;
  busy: boolean;
  error: string;
  onCorrect: (correction: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState("");

  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-4 md:p-6">
      <h2 className="text-[16px] font-semibold leading-[22px] text-ink md:text-[18px] md:leading-6">AI가 읽은 그림</h2>
      {scene && <DrawingPreview scene={scene} />}
      {reading.elements.length > 0 ? (
        <ul className="list-disc pl-4 text-[14px] leading-[22px] text-ink marker:text-brand">
          {reading.elements.map((l, i) => (
            <li key={i}>{l}</li>
          ))}
        </ul>
      ) : (
        <p className="text-[13px] leading-5 text-muted">그림에서 읽어 낸 내용이 없어요.</p>
      )}
      {reading.unclear.length > 0 && (
        <div className="rounded-xl bg-warn-bg px-3 py-2 text-[12px] leading-[18px] text-warn-fg">
          <p className="font-semibold">평가 제외 · 알아보기 어려운 부분</p>
          <ul className="list-disc pl-4">
            {reading.unclear.map((l, i) => (
              <li key={i}>{l}</li>
            ))}
          </ul>
        </div>
      )}

      {editing ? (
        <div className="flex flex-col gap-2">
          <label htmlFor="drawing-fix" className="text-[12px] leading-[18px] text-muted">
            어떻게 다른지 알려 주세요. 이 설명을 반영해 처음부터 다시 확인해요.
          </label>
          <textarea
            id="drawing-fix"
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={EVAL_DRAWING_CORRECTION_MAX_CHARS}
            rows={3}
            placeholder="예: 가운데 화살표는 캘빈 회로에서 명반응 쪽이 아니라 반대 방향이에요."
            className="w-full resize-y rounded-xl border border-line px-3 py-2 text-[14px] leading-5 text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/30"
          />
          <div className="flex gap-2">
            <button
              type="button"
              disabled={busy || !text.trim()}
              onClick={() => onCorrect(text.trim())}
              className={`rounded-full bg-brand px-4 py-2 text-[12px] font-semibold leading-4 text-white hover:bg-brand-900 disabled:opacity-40 ${focusRing}`}
            >
              {busy ? "확인하는 중…" : "반영해서 다시 확인"}
            </button>
            <button type="button" disabled={busy} onClick={() => setEditing(false)} className={`rounded-xl border border-line px-4 py-2 text-[12px] font-semibold leading-4 text-muted hover:bg-surface-2 ${focusRing}`}>
              취소
            </button>
          </div>
        </div>
      ) : (
        <button type="button" onClick={() => setEditing(true)} className={`self-start rounded-xl border border-line px-3 py-2 text-[12px] font-semibold leading-4 text-muted hover:bg-surface-2 ${focusRing}`}>
          다르게 읽었어요
        </button>
      )}
      {error && (
        <p role="alert" className="text-[12px] leading-[18px] text-bad-fg">
          {error}
        </p>
      )}
    </section>
  );
}
