"use client";

import dynamic from "next/dynamic";

/**
 * 작성 화면은 localStorage·Excalidraw 를 쓰므로 브라우저에서만 불러온다.
 * Excalidraw 글꼴은 외부 CDN 이 아니라 우리 서버(/excalidraw-assets)에서 받는다.
 * 글꼴 복사는 scripts/copy-excalidraw-assets.mjs (predev / prebuild).
 */
const WriteWorkspace = dynamic(
  () => {
    (window as unknown as { EXCALIDRAW_ASSET_PATH?: string }).EXCALIDRAW_ASSET_PATH = "/excalidraw-assets/";
    return import("./WriteWorkspace");
  },
  {
    ssr: false,
    loading: () => <p className="px-4 py-8 text-[14px] leading-5 text-muted">작성 화면을 불러오는 중이에요…</p>,
  },
);

export function WriteLoader() {
  return <WriteWorkspace />;
}
