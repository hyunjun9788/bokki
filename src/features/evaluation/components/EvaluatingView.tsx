"use client";

import { useEffect, useRef, useState } from "react";

// 실제 진행 단계를 알 수 없으므로 퍼센트·완료 표시 없이 문구만 돌려 보여 준다.
const MESSAGES = [
  "보끼가 작성한 글을 가방에 챙겨 뛰어가는 중…",
  "핵심 개념이 빠지지 않았는지 밑줄 긋는 중…",
  "놓치기 쉬운 포인트를 포스트잇에 정리하는 중…",
];
const ROTATE_MS = 3500;

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

/**
 * 달리는 보끼(반복 재생). 영상 배경이 옅은 회색이라 가장자리를 흐리게 지워 흰 팝업에 섞는다.
 * "동작 줄이기" 설정이면 첫 장면에서 멈춘다.
 */
function RunningBokki() {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // 자동재생이 막히면 poster 그림이 남는다.
    v.play().catch(() => {});
  }, []);
  return (
    <video
      ref={ref}
      src="/feedback/running.mp4"
      poster="/feedback/running.jpg"
      muted
      loop
      playsInline
      preload="auto"
      aria-hidden
      tabIndex={-1}
      className="h-[144px] w-[128px] mix-blend-multiply [mask-image:radial-gradient(closest-side,#000_72%,transparent_100%)]"
    />
  );
}

/** AI 응답을 기다리는 동안의 팝업 내용. */
export function EvaluatingView({ savedLabel, onLeave }: { savedLabel: string; onLeave: () => void }) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const t = window.setInterval(() => setStep((s) => (s + 1) % MESSAGES.length), ROTATE_MS);
    return () => window.clearInterval(t);
  }, []);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface-2 px-4 py-2 md:px-6">
        <p className="rounded-full bg-ok-bg px-2 py-1 text-[11px] font-medium leading-4 text-ok-fg">✓ {savedLabel}</p>
        <p className="text-[11px] font-medium leading-4 text-muted">보통 몇십 초 안에 끝나요</p>
      </div>

      <div className="flex flex-col items-center gap-4 px-4 py-6 text-center md:px-8 md:py-8">
        <RunningBokki />
        <div className="flex flex-col gap-1">
          <h2 id="eval-ask-title" className="sr-only">
            AI가 확인하는 중이에요
          </h2>
          <p className="min-h-6 text-[16px] font-semibold leading-6 text-ink md:text-[18px]">{MESSAGES[step]}</p>
          <p className="text-[12px] leading-[18px] text-muted md:text-[14px] md:leading-5">작성한 설명을 차근차근 살펴보고 있어요.</p>
        </div>
        <div role="progressbar" aria-label="AI 확인 진행 중" className="h-2 w-full overflow-hidden rounded-full bg-track">
          <div className="animate-indeterminate h-full w-1/3 rounded-full bg-brand" />
        </div>
        <div className="w-full rounded-xl border border-line bg-surface-2 p-3 text-left text-[12px] leading-[18px]">
          <p className="font-semibold text-ink">기다리는 동안 잠깐 떠올려 볼까요?</p>
          <p className="text-muted">방금 적은 설명에서 가장 헷갈렸던 한 문장을 머릿속으로 짚어 보세요.</p>
        </div>
      </div>

      <div className="flex flex-col items-center gap-1 border-t border-line bg-surface px-4 py-2 md:px-6 md:py-4">
        <button type="button" onClick={onLeave} className={`w-full rounded-full bg-brand-50 px-4 py-2 text-[12px] font-semibold leading-4 text-brand-900 hover:bg-chip ${focusRing}`}>
          기다리지 않고 나가기 →
        </button>
        <p className="text-center text-[12px] leading-[18px] text-muted">다른 화면으로 가도 계속 확인해요. 창을 닫거나 새로고침하지는 마세요.</p>
      </div>
    </>
  );
}
