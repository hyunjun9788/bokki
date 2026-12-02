"use client";

import { useEffect, useRef, useState } from "react";

/**
 * 영상에서 캐릭터가 처음 나타나는 시각(초).
 * 원본 영상은 이 시점 직전까지 완전히 빈 화면이다가, 캐릭터가 이미 일부 나온 프레임으로 컷 전환된다.
 * (0.983초 프레임은 빈 화면, 1.0초 프레임은 캐릭터가 약 40% 노출 — 프레임 단위로 확인함)
 * 영상을 다시 내보내면 이 값도 함께 확인할 것.
 */
const CUT_AT = 0.98;

/**
 * 히어로 왼쪽에서 고개를 내미는 캐릭터 영상.
 * 컷 시점까지는 래퍼를 화면 왼쪽 밖에 두고, 영상 재생 시간이 컷에 닿는 순간부터 슬라이드로 들어오게 해
 * "완전히 안 보이다가 빼꼼" 하는 흐름을 만든다. 시작 시각을 고정 지연이 아니라 재생 시간으로 맞추므로
 * 로딩·하이드레이션 타이밍이 달라도 어긋나지 않는다.
 * 원본은 1920x1080이고 캐릭터가 왼쪽 600px 안에 있어 래퍼로 그 영역만 잘라 보여준다.
 */
export function PeekVideo() {
  const ref = useRef<HTMLVideoElement>(null);
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;

    let raf = 0;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const showFinal = () => {
      // "동작 줄이기" 설정이거나 자동재생이 막힌 경우: 캐릭터가 다 나온 마지막 프레임만 보여준다.
      v.pause();
      v.currentTime = Math.max(0, v.duration - 0.05);
      setEntered(true);
    };

    const watch = () => {
      if (v.currentTime >= CUT_AT) {
        setEntered(true);
        return;
      }
      raf = requestAnimationFrame(watch);
    };

    if (reduce) {
      if (v.readyState >= 1) showFinal();
      else v.addEventListener("loadedmetadata", showFinal, { once: true });
      return () => v.removeEventListener("loadedmetadata", showFinal);
    }

    raf = requestAnimationFrame(watch);
    // 하이드레이션 전에 이미 재생이 시작됐을 수 있고, 자동재생이 막힐 수도 있어 play()를 한 번 더 시도한다.
    v.play().catch(() => {
      cancelAnimationFrame(raf);
      if (v.readyState >= 1) showFinal();
      else v.addEventListener("loadedmetadata", showFinal, { once: true });
    });

    return () => {
      cancelAnimationFrame(raf);
      v.removeEventListener("loadedmetadata", showFinal);
    };
  }, []);

  return (
    <div
      aria-hidden
      className={`pointer-events-none absolute left-0 top-14 hidden h-[331px] w-[183px] overflow-hidden mix-blend-multiply lg:block ${
        entered ? "animate-peek-slide" : "-translate-x-full"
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
        className="h-[331px] w-[588px] max-w-none brightness-[1.06]"
      />
    </div>
  );
}
