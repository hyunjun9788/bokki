"use client";

import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";

/**
 * 재복습 화면도 localStorage·Excalidraw 를 쓰므로 브라우저에서만 불러온다(WriteLoader 와 같은 이유).
 * 복습할 학습은 ?study=<id> 로 받는다.
 */
const ReviewWorkspace = dynamic(
  () => {
    (window as unknown as { EXCALIDRAW_ASSET_PATH?: string }).EXCALIDRAW_ASSET_PATH = "/excalidraw-assets/";
    return import("./ReviewWorkspace");
  },
  {
    ssr: false,
    loading: () => <p className="px-4 py-8 text-[14px] leading-5 text-muted">복습 화면을 불러오는 중이에요…</p>,
  },
);

export function ReviewLoader() {
  const params = useSearchParams();
  const studyId = params.get("study");
  const next = params.get("next");
  // 다른 학습으로 바뀌면 편집기를 새로 만든다.
  return <ReviewWorkspace key={`${studyId ?? "none"}:${next ?? ""}`} studyId={studyId} next={next} />;
}
