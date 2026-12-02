import type { QuestionSource } from "./question-suggester";

/**
 * 질문 선택 단계에서 고른 질문. 로그인·DB 연결 전 임시로 브라우저(localStorage)에 둔다.
 * source 가 'none' 이면 질문 없이 자유 설명으로 시작한다(기획서 3·4장).
 */
export type QuestionDraft = {
  text: string;
  source: QuestionSource;
  evidenceExcerpt: string | null;
  /** AI 가 제안한 질문을 사용자가 고쳤는지 */
  edited: boolean;
  savedAt: number;
};

const KEY = "bokki:question-draft:v1";
const SOURCES: QuestionSource[] = ["ai_material", "ai_general", "user", "none"];
const listeners = new Set<() => void>();

export function saveQuestionDraft(draft: QuestionDraft): boolean {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(draft));
  } catch {
    return false;
  }
  listeners.forEach((l) => l());
  return true;
}

export function subscribeQuestionDraft(onChange: () => void): () => void {
  listeners.add(onChange);
  window.addEventListener("storage", onChange);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function getQuestionDraftSnapshot(): string | null {
  try {
    return window.localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function getServerQuestionDraftSnapshot(): null {
  return null;
}

export function parseQuestionDraft(raw: string | null): QuestionDraft | null {
  if (!raw) return null;
  try {
    const v: unknown = JSON.parse(raw);
    if (typeof v !== "object" || v === null) return null;
    const d = v as Record<string, unknown>;
    if (typeof d.text !== "string" || !SOURCES.includes(d.source as QuestionSource)) return null;
    return {
      text: d.text,
      source: d.source as QuestionSource,
      evidenceExcerpt: typeof d.evidenceExcerpt === "string" ? d.evidenceExcerpt : null,
      edited: d.edited === true,
      savedAt: typeof d.savedAt === "number" ? d.savedAt : 0,
    };
  } catch {
    return null;
  }
}

export function clearQuestionDraft(): void {
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    return;
  }
  listeners.forEach((l) => l());
}
