"use client";

import { useEffect, useRef, useState } from "react";

/**
 * 히어로 왼쪽에서 고개를 내미는 캐릭터 영상.
 * 영상이 실제로 재생되기 시작할 때까지는 완전히 숨겨서, 처음엔 아무것도 안 보이다가 빼꼼 나오게 한다.
 * (poster를 쓰면 영상 시작 전에 캐릭터가 먼저 보여 부자연스럽다.)
 * 원본은 1920x1080이고 캐릭터가 왼쪽 600px 안에 있어 래퍼로 그 영역만 잘라 보여준다.
 */
export function PeekVideo() {
  const ref = useRef<HTMLVideoElement>(null);
  const [shown, setShown] = useState(false);

  // 자동재생이 하이드레이션보다 먼저 시작되면 onPlaying 이벤트를 놓치므로, 마운트 후 현재 상태를 직접 확인한다.
  useEffect(() => {
    const v = ref.current;
    if (!v) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const showFinal = () => {
      // "동작 줄이기" 설정이면 재생하지 않고 마지막 프레임(완전히 나온 모습)만 보여준다.
      v.pause();
      v.currentTime = Math.max(0, v.duration - 0.05);
      setShown(true);
    };
    const onPlaying = () => setShown(true);

    if (reduce) {
      if (v.readyState >= 1) showFinal();
      else v.addEventListener("loadedmetadata", showFinal, { once: true });
      return () => v.removeEventListener("loadedmetadata", showFinal);
    }

    v.addEventListener("playing", onPlaying);
    if (!v.paused && v.readyState >= 3) setShown(true);
    // 자동재생이 막힌 경우를 대비해 재생을 한 번 더 시도하고, 끝내 안 되면 마지막 장면을 보여준다.
    v.play().catch(() => {
      if (v.readyState >= 1) showFinal();
      else v.addEventListener("loadedmetadata", showFinal, { once: true });
    });
    return () => {
      v.removeEventListener("playing", onPlaying);
      v.removeEventListener("loadedmetadata", showFinal);
    };
  }, []);

  return (
    <div
      aria-hidden
      className={`pointer-events-none absolute left-0 top-14 hidden h-[331px] w-[183px] overflow-hidden mix-blend-multiply lg:block ${
        shown ? "animate-peek-slide" : "-translate-x-full"
      }`}
    >
      <video
        ref={ref}
        src="/landing/character-peek.mp4"
        autoPlay
        muted
        playsInline
        preload="auto"
        tabIndex={-1}
        className={`h-[331px] w-[588px] max-w-none brightness-[1.06] transition-opacity duration-300 ${
          shown ? "opacity-100" : "opacity-0"
        }`}
      />
    </div>
  );
}
