"use client";

import { useRef, useState } from "react";

/**
 * 히어로 왼쪽에서 고개를 내미는 캐릭터 영상.
 * 영상이 실제로 재생되기 시작할 때까지는 완전히 숨겨서, 처음엔 아무것도 안 보이다가 빼꼼 나오게 한다.
 * (poster를 쓰면 영상 시작 전에 캐릭터가 먼저 보여 부자연스럽다.)
 * 원본은 1920x1080이고 캐릭터가 왼쪽 600px 안에 있어 래퍼로 그 영역만 잘라 보여준다.
 */
export function PeekVideo() {
  const ref = useRef<HTMLVideoElement>(null);
  const [shown, setShown] = useState(false);

  function onLoadedMetadata() {
    const v = ref.current;
    if (!v) return;
    // "동작 줄이기" 설정이면 재생하지 않고 마지막 프레임(완전히 나온 모습)만 보여준다.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      v.pause();
      v.currentTime = v.duration;
      setShown(true);
    }
  }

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
        onLoadedMetadata={onLoadedMetadata}
        onPlaying={() => setShown(true)}
        className={`h-[331px] w-[588px] max-w-none brightness-[1.06] transition-opacity duration-300 ${
          shown ? "opacity-100" : "opacity-0"
        }`}
      />
    </div>
  );
}
