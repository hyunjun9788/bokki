import { parseTags } from "@/features/topics/tags";
import type { topics } from "@/server/db/schema";

/**
 * 새 학습 "시작" 단계에서 입력한 주제 초안.
 *
 * 로그인·DB 연결 전이라 브라우저(localStorage)에만 임시 저장한다. 필드는 DB `topics` / `material_versions` 와
 * 같은 모양으로 맞춰 두어, 나중에 저장소만 DB 로 바꾸면 화면은 그대로 쓸 수 있다.
 *
 * 개인정보·자료 원문은 이벤트 로그에 넣지 않는다(CLAUDE.md). 이 초안은 로그로 보내지 않는다.
 */

/** 내 자료 기준(material) / 자료 없이 시작(general) — DB basis_type 과 동일 */
export type TopicMode = (typeof topics.$inferInsert)["mode"];

export type TopicDraft = {
  title: string;
  /** 선택: 학습 목적 */
  purpose: string;
  /** 선택: 범위 */
  scope: string;
  mode: TopicMode;
  /** 선택: 사용자가 붙인 태그(여러 개) */
  tags: string[];
  /** 선택: 넣을 폴더(없으면 미분류) */
  folderId: string | null;
  /** mode 가 material 일 때만 값이 있다. 자료 버전 1의 내용이 된다. */
  materialText: string;
  savedAt: number;
};

export const TITLE_MAX_CHARS = 100;
/** TODO: 기획서 5.1 — 입력 한도는 실제 비용과 성능을 확인해 정한다. 확정 전까지의 임시값. */
export const MATERIAL_MAX_CHARS = 20000;

const KEY = "bokki:topic-draft:v1";
const listeners = new Set<() => void>();

export function saveTopicDraft(draft: TopicDraft): boolean {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(draft));
  } catch {
    // 저장 공간 부족·사생활 보호 모드 등 — 호출한 쪽이 실패를 안내한다.
    return false;
  }
  listeners.forEach((l) => l());
  return true;
}

export function subscribeTopicDraft(onChange: () => void): () => void {
  listeners.add(onChange);
  window.addEventListener("storage", onChange);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onChange);
  };
}

/** useSyncExternalStore 용: 문자열은 같은 값이면 같은 참조로 비교되므로 안전하다. */
export function getTopicDraftSnapshot(): string | null {
  try {
    return window.localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function getServerTopicDraftSnapshot(): null {
  return null;
}

export function parseTopicDraft(raw: string | null): TopicDraft | null {
  if (!raw) return null;
  try {
    const v: unknown = JSON.parse(raw);
    if (typeof v !== "object" || v === null) return null;
    const d = v as Record<string, unknown>;
    if (typeof d.title !== "string" || (d.mode !== "material" && d.mode !== "general")) return null;
    return {
      title: d.title,
      purpose: typeof d.purpose === "string" ? d.purpose : "",
      scope: typeof d.scope === "string" ? d.scope : "",
      mode: d.mode,
      tags: parseTags(d.tags),
      folderId: typeof d.folderId === "string" ? d.folderId : null,
      materialText: typeof d.materialText === "string" ? d.materialText : "",
      savedAt: typeof d.savedAt === "number" ? d.savedAt : 0,
    };
  } catch {
    return null;
  }
}

/** 학습을 완료해 저장소로 옮긴 뒤, 다음 새 학습이 빈 입력으로 시작하도록 초안을 지운다. */
export function clearTopicDraft(): void {
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    return;
  }
  listeners.forEach((l) => l());
}
