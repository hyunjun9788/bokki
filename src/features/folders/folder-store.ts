import { unassignFolders } from "@/features/review/study-store";

/**
 * 내 폴더. 학습 주제를 과목·분야별로 모아 보는 사용자 분류이며 2단계(상위/하위)까지 만든다.
 * 이름은 사용자가 정한다(특정 전공으로 대상을 제한하지 않는다는 기획서 원칙).
 *
 * 로그인·DB 연결 전이라 브라우저(localStorage)에 둔다. 필드는 DB `folders` 와 같은 모양이다.
 */

export type Folder = {
  id: string;
  name: string;
  parentId: string | null;
  createdAt: number;
};

export const FOLDER_NAME_MAX = 30;
/** 상위 폴더 아래 하위 폴더 한 단계까지. */
export const FOLDER_MAX_DEPTH = 2;

const KEY = "bokki:folders:v1";
const listeners = new Set<() => void>();

export type FolderResult = { ok: true; id: string } | { ok: false; error: string };

/* ---------- 읽기 ---------- */

export function subscribeFolders(onChange: () => void): () => void {
  listeners.add(onChange);
  window.addEventListener("storage", onChange);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onChange);
  };
}

/** useSyncExternalStore 용: 문자열은 같은 값이면 같은 참조로 비교된다. */
export function getFoldersSnapshot(): string | null {
  try {
    return window.localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function getServerFoldersSnapshot(): null {
  return null;
}

export function parseFolders(raw: string | null): Folder[] {
  if (!raw) return [];
  try {
    const v: unknown = JSON.parse(raw);
    if (!Array.isArray(v)) return [];
    const list = v.flatMap((x): Folder[] => {
      if (typeof x !== "object" || x === null) return [];
      const d = x as Record<string, unknown>;
      if (typeof d.id !== "string" || typeof d.name !== "string" || !d.name.trim()) return [];
      return [
        {
          id: d.id,
          name: d.name.trim().slice(0, FOLDER_NAME_MAX),
          parentId: typeof d.parentId === "string" ? d.parentId : null,
          createdAt: typeof d.createdAt === "number" ? d.createdAt : 0,
        },
      ];
    });
    // 부모가 없어졌거나 3단계 이상으로 저장된 폴더는 최상위로 올려 화면에서 사라지지 않게 한다.
    const byId = new Map(list.map((f) => [f.id, f]));
    return list.map((f) => {
      const parent = f.parentId ? byId.get(f.parentId) : undefined;
      return f.parentId && (!parent || parent.parentId) ? { ...f, parentId: null } : f;
    });
  } catch {
    return [];
  }
}

/* ---------- 트리 ---------- */

export type FolderNode = Folder & { children: Folder[] };

/** 상위 폴더와 그 하위 폴더. 만든 순서대로. */
export function folderTree(folders: Folder[]): FolderNode[] {
  const byTime = (a: Folder, b: Folder) => a.createdAt - b.createdAt;
  return folders
    .filter((f) => !f.parentId)
    .sort(byTime)
    .map((root) => ({ ...root, children: folders.filter((f) => f.parentId === root.id).sort(byTime) }));
}

/** 상위 → 하위 순서의 경로(빵부스러기 표시용). */
export function folderPath(folders: Folder[], id: string): Folder[] {
  const f = folders.find((x) => x.id === id);
  if (!f) return [];
  const parent = f.parentId ? folders.find((x) => x.id === f.parentId) : undefined;
  return parent ? [parent, f] : [f];
}

/** 폴더 자신과 그 하위 폴더의 id. */
export function folderIdsWithin(folders: Folder[], id: string): string[] {
  return [id, ...folders.filter((f) => f.parentId === id).map((f) => f.id)];
}

/* ---------- 쓰기 ---------- */

function write(list: Folder[]): boolean {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    return false;
  }
  listeners.forEach((l) => l());
  return true;
}

const newId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

function validateName(raw: string, siblings: Folder[], selfId?: string): string | null {
  const name = raw.trim();
  if (!name) return "폴더 이름을 입력해 주세요.";
  if (siblings.some((f) => f.id !== selfId && f.name.toLowerCase() === name.toLowerCase())) return "같은 이름의 폴더가 있어요.";
  return null;
}

export function createFolder(rawName: string, parentId: string | null, now = Date.now()): FolderResult {
  const list = parseFolders(getFoldersSnapshot());
  const parent = parentId ? list.find((f) => f.id === parentId) : undefined;
  if (parentId && !parent) return { ok: false, error: "상위 폴더를 찾을 수 없어요." };
  if (parent?.parentId) return { ok: false, error: "하위 폴더 안에는 폴더를 더 만들 수 없어요. 2단계까지만 지원해요." };
  const error = validateName(rawName, list.filter((f) => f.parentId === parentId));
  if (error) return { ok: false, error };
  const folder: Folder = { id: newId(), name: rawName.trim().slice(0, FOLDER_NAME_MAX), parentId, createdAt: now };
  return write([...list, folder]) ? { ok: true, id: folder.id } : { ok: false, error: "저장하지 못했어요. 잠시 뒤 다시 시도해 주세요." };
}

export function renameFolder(id: string, rawName: string): FolderResult {
  const list = parseFolders(getFoldersSnapshot());
  const target = list.find((f) => f.id === id);
  if (!target) return { ok: false, error: "폴더를 찾을 수 없어요." };
  const error = validateName(rawName, list.filter((f) => f.parentId === target.parentId), id);
  if (error) return { ok: false, error };
  const name = rawName.trim().slice(0, FOLDER_NAME_MAX);
  return write(list.map((f) => (f.id === id ? { ...f, name } : f))) ? { ok: true, id } : { ok: false, error: "저장하지 못했어요. 잠시 뒤 다시 시도해 주세요." };
}

/** 폴더와 그 하위 폴더를 지운다. 안에 있던 학습은 지워지지 않고 '미분류'로 돌아간다. */
export function deleteFolder(id: string): boolean {
  const list = parseFolders(getFoldersSnapshot());
  const gone = new Set(folderIdsWithin(list, id));
  if (!write(list.filter((f) => !gone.has(f.id)))) return false;
  return unassignFolders([...gone]);
}
