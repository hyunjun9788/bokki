import type { SceneSnapshot } from "@/features/attempts/attempt-draft";

/** 긴 변의 최대 픽셀. 글씨를 읽을 수 있으면서 이미지 토큰이 과하지 않은 크기 */
const MAX_SIDE = 1568;

/** 장면 전체(화면 밖 요소 포함)를 흰 배경 PNG 로 만든다. 브라우저에서만 쓴다. 실패하면 null. */
export async function renderScene(scene: SceneSnapshot, maxSide = MAX_SIDE): Promise<Blob | null> {
  if (scene.elements.length === 0) return null;
  try {
    (window as unknown as { EXCALIDRAW_ASSET_PATH?: string }).EXCALIDRAW_ASSET_PATH = "/excalidraw-assets/";
    const { exportToBlob } = await import("@excalidraw/excalidraw");
    return await exportToBlob({
      elements: scene.elements as never,
      files: scene.files as never,
      appState: { exportBackground: true, viewBackgroundColor: "#ffffff" },
      mimeType: "image/png",
      exportPadding: 24,
      getDimensions: (width: number, height: number) => {
        const scale = Math.min(maxSide / Math.max(width, height), 2);
        return { width: width * scale, height: height * scale, scale };
      },
    });
  } catch {
    return null;
  }
}

/** data URL 접두어를 뺀 base64 */
export function toBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(",")[1] ?? "");
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
}
