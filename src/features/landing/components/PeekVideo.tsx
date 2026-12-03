"use client";

import { useEffect, useRef } from "react";

/**
 * 히어로 왼쪽에서 고개를 내미는 캐릭터 영상 (한 번 재생 후 마지막 프레임에서 정지).
 * 영상은 완전히 빈 흰 화면에서 시작해 캐릭터가 왼쪽에서 들어오도록 만들어져 있다.
 * 원본은 1920x1080이고 캐릭터가 왼쪽 600px 안에 있어 래퍼로 그 영역만 잘라 보여준다.
 * 배경이 흰색이라 multiply로 섞는다.
 */
/** "슉" 등장: 들어오는 구간(영상 앞 1.5초)은 빠르게, 그 뒤 고개를 기울이는 동작은 감속한다. */
const ENTER_RATE = 5;
const SETTLE_RATE = 1.5;
const ENTER_END_SEC = 1.2;
const SETTLE_START_SEC = 2;

function rateAt(time: number) {
  const p = Math.min(1, Math.max(0, (time - ENTER_END_SEC) / (SETTLE_START_SEC - ENTER_END_SEC)));
  return ENTER_RATE + (SETTLE_RATE - ENTER_RATE) * p;
}

export function PeekVideo() {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    // 재생 위치에 맞춰 매 프레임 속도를 조절한다.
    let frame = 0;
    const tick = () => {
      v.playbackRate = rateAt(v.currentTime);
      if (!v.ended) frame = requestAnimationFrame(tick);
    };
    tick();

    // "동작 줄이기" 설정이거나 자동재생이 막힌 경우: 캐릭터가 다 나온 마지막 프레임만 보여준다.
    const showFinal = () => {
      v.pause();
      v.currentTime = Math.max(0, v.duration - 0.05);
    };
    const whenReady = () => {
      if (v.readyState >= 1) showFinal();
      else v.addEventListener("loadedmetadata", showFinal, { once: true });
    };

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      whenReady();
    } else {
      // 하이드레이션 전에 autoplay가 막혔을 수 있어 한 번 더 재생을 시도한다.
      v.play().catch(whenReady);
    }
    return () => {
      cancelAnimationFrame(frame);
      v.removeEventListener("loadedmetadata", showFinal);
    };
  }, []);

  return (
    <div
      aria-hidden
      className="pointer-events-none absolute left-0 top-14 hidden h-[331px] w-[183px] overflow-hidden mix-blend-multiply lg:block"
    >
      <video
        ref={ref}
        src="/landing/character-peek.mp4"
        autoPlay
        muted
        playsInline
        preload="auto"
        tabIndex={-1}
        className="h-[331px] w-[588px] max-w-none"
      />
    </div>
  );
}
