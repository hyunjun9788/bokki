"use client";

import "@excalidraw/excalidraw/index.css";
import { Excalidraw, MainMenu } from "@excalidraw/excalidraw";
import type { ExcalidrawProps } from "@excalidraw/excalidraw/types";
import type { SceneSnapshot } from "@/features/attempts/attempt-draft";

/**
 * Excalidraw 캔버스. 브라우저에서만 불러온다(WriteLoader 의 dynamic ssr:false).
 * 기획서 5.2: 협업·공유·불러오기·내보내기는 별도 검토 대상이라 메뉴에서 뺀다.
 */
export type SceneChange = SceneSnapshot;

type Props = {
  initial: SceneSnapshot | null;
  onSceneChange: (scene: SceneChange) => void;
  readOnly?: boolean;
};

export default function ExcalidrawCanvas({ initial, onSceneChange, readOnly = false }: Props) {
  const initialData = initial
    ? ({
        elements: initial.elements,
        files: initial.files,
        appState: { viewBackgroundColor: "#ffffff" },
        scrollToContent: true,
      } as unknown as ExcalidrawProps["initialData"])
    : { appState: { viewBackgroundColor: "#ffffff" } };

  return (
    <Excalidraw
      langCode="ko-KR"
      viewModeEnabled={readOnly}
      initialData={initialData}
      UIOptions={{
        canvasActions: {
          loadScene: false,
          saveToActiveFile: false,
          export: false,
          saveAsImage: false,
          toggleTheme: false,
        },
      }}
      onChange={(elements, _appState, files) => {
        onSceneChange({
          elements: elements.filter((e) => !e.isDeleted) as unknown as unknown[],
          files: files as unknown as Record<string, unknown>,
        });
      }}
    >
      <MainMenu>
        <MainMenu.DefaultItems.ClearCanvas />
        <MainMenu.DefaultItems.ChangeCanvasBackground />
        <MainMenu.DefaultItems.Help />
      </MainMenu>
    </Excalidraw>
  );
}
