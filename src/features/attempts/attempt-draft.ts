/**
 * 설명(작성) 단계의 임시 저장. 로그인·DB 연결 전이라 브라우저(localStorage)에만 둔다.
 * 필드는 DB `attempts`(answer_text, scene_data, material_opened)와 같은 의미로 맞춘다.
 *
 * - 주제 초안·질문 초안의 저장 시각에 묶는다. 주제나 질문이 바뀌면 이전 작성물이 섞이지 않게 새로 시작한다.
 * - 작성 원문·그림은 이벤트 로그로 보내지 않는다(CLAUDE.md).
 */
/** 에디터(Tiptap) 문서 JSON. 서식 정보를 포함한다. */
export type AnswerDoc = Record<string, unknown>;

export type SceneSnapshot = {
  /** Excalidraw 요소(삭제되지 않은 것만) */
  elements: unknown[];
  /** 첨부 이미지 파일 */
  files: Record<string, unknown>;
};

export type AttemptDraft = {
  topicSavedAt: number;
  questionSavedAt: number;
  /** 서식을 뺀 순수 글자. AI 평가에는 이것만 보낸다. */
  answerText: string;
  /** 서식이 있는 문서. 없으면(이전 형식) answerText 로 복원한다. */
  answerDoc: AnswerDoc | null;
  scene: SceneSnapshot | null;
  /** 복습 중 자료를 열람했는지(기획서 3장: 열람 여부를 시도 기록에 표시) */
  materialOpened: boolean;
  /** 그림 없이 글로만 설명(기획서 7장) */
  textOnly: boolean;
  savedAt: number;
};

const KEY = "bokki:attempt-draft:v1";

export function saveAttemptDraft(draft: AttemptDraft): boolean {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(draft));
    return true;
  } catch {
    // 저장 공간 부족(그림 이미지가 큰 경우 등) — 호출한 쪽이 실패 상태를 보여준다.
    return false;
  }
}

/** 현재 주제·질문에 맞는 작성물만 돌려준다. 맞지 않으면 null(새로 시작). */
export function loadAttemptDraft(topicSavedAt: number, questionSavedAt: number): AttemptDraft | null {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const v: unknown = JSON.parse(raw);
    if (typeof v !== "object" || v === null) return null;
    const d = v as Record<string, unknown>;
    if (d.topicSavedAt !== topicSavedAt || d.questionSavedAt !== questionSavedAt) return null;
    const scene = d.scene as Record<string, unknown> | null | undefined;
    return {
      topicSavedAt,
      questionSavedAt,
      answerText: typeof d.answerText === "string" ? d.answerText : "",
      answerDoc:
        typeof d.answerDoc === "object" && d.answerDoc !== null && !Array.isArray(d.answerDoc)
          ? (d.answerDoc as AnswerDoc)
          : null,
      scene:
        scene && Array.isArray(scene.elements)
          ? { elements: scene.elements, files: (scene.files as Record<string, unknown>) ?? {} }
          : null,
      materialOpened: d.materialOpened === true,
      textOnly: d.textOnly === true,
      savedAt: typeof d.savedAt === "number" ? d.savedAt : 0,
    };
  } catch {
    return null;
  }
}

export function clearAttemptDraft(): void {
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    // 지우지 못해도 다음 작성은 주제·질문 저장 시각이 달라 섞이지 않는다.
  }
}
