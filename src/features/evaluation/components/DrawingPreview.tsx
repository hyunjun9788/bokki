"use client";

import { useEffect, useState } from "react";
import type { SceneSnapshot } from "@/features/attempts/attempt-draft";
import { renderScene } from "@/features/evaluation/render-scene";

/** AI 에게 보내는 그림 그대로의 미리보기(화면 밖 요소 포함). 평가 범위를 사용자가 확인한다(기획서 5.2). */
export function DrawingPreview({ scene }: { scene: SceneSnapshot }) {
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    let made: string | null = null;
    renderScene(scene, 800).then((blob) => {
      if (!alive) return;
      if (!blob) return setFailed(true);
      made = URL.createObjectURL(blob);
      setUrl(made);
    });
    return () => {
      alive = false;
      if (made) URL.revokeObjectURL(made);
    };
  }, [scene]);

  if (failed) return <p className="text-[12px] leading-[18px] text-bad-fg">그림 미리보기를 만들지 못했어요.</p>;
  if (!url) return <p className="text-[12px] leading-[18px] text-muted">그림 미리보기를 만드는 중이에요…</p>;
  // 브라우저에서 만든 blob 주소라 next/image 를 쓰지 않는다.
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={url} alt="AI에게 보낼 그림 미리보기" className="max-h-48 w-full rounded-lg border border-line bg-white object-contain" />;
}
