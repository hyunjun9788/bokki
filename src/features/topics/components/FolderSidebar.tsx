"use client";

import { useState, type KeyboardEvent, type MouseEvent } from "react";
import {
  createFolder,
  deleteFolder,
  FOLDER_NAME_MAX,
  folderIdsWithin,
  folderTree,
  renameFolder,
  type Folder,
} from "@/features/folders/folder-store";
import { isDue, type Study } from "@/features/review/study-store";
import { hasTag } from "@/features/topics/tags";
import { AppIcon, type IconName } from "@/shared/ui/icons";

export type TopicView =
  | { kind: "all" }
  | { kind: "today" }
  | { kind: "favorites" }
  | { kind: "unfiled" }
  | { kind: "folder"; id: string };

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-brand";
const rowBase = `flex min-w-0 flex-1 items-center gap-2 rounded-lg px-2 py-2 text-left text-[14px] leading-5 ${focusRing}`;

/** 폴더 이름 입력(새 폴더·이름 바꾸기). Enter 로 확정, Esc 로 취소. 한글 조합 중 Enter 는 글자 확정이라 무시한다. */
function NameInput({
  initial,
  label,
  onSubmit,
  onCancel,
  error,
}: {
  initial: string;
  label: string;
  onSubmit: (name: string) => void;
  onCancel: () => void;
  error: string;
}) {
  const [value, setValue] = useState(initial);
  function onKey(e: KeyboardEvent<HTMLInputElement>) {
    if (e.nativeEvent.isComposing) return;
    if (e.key === "Enter") {
      e.preventDefault();
      onSubmit(value);
    } else if (e.key === "Escape") onCancel();
  }
  return (
    <div className="flex flex-col gap-1 px-1 py-1">
      <input
        autoFocus
        value={value}
        maxLength={FOLDER_NAME_MAX}
        aria-label={label}
        aria-invalid={!!error}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={onKey}
        onBlur={onCancel}
        placeholder="폴더 이름"
        className="w-full rounded-lg border border-brand bg-white px-2 py-1.5 text-[14px] leading-5 text-ink placeholder:text-placeholder focus:outline-none focus:ring-2 focus:ring-brand/30 aria-[invalid=true]:border-bad-fg"
      />
      {error && (
        <p role="alert" className="text-[12px] leading-4 text-bad-fg">
          {error}
        </p>
      )}
    </div>
  );
}

type Edit = { kind: "new"; parentId: string | null } | { kind: "rename"; id: string } | null;

/**
 * 내 학습 사이드바: 보기(전체·오늘의 복습·즐겨찾기·미분류), 내 폴더(2단계), 태그.
 * 폴더·태그는 사용자가 정한다. 숫자는 그 보기에 속한 학습 주제 수다.
 */
export function FolderSidebar({
  view,
  onView,
  folders,
  studies,
  today,
  tags,
  activeTags,
  onToggleTag,
  onError,
}: {
  view: TopicView;
  onView: (v: TopicView) => void;
  folders: Folder[];
  studies: Study[];
  today: number;
  tags: { tag: string; count: number }[];
  activeTags: string[];
  onToggleTag: (tag: string) => void;
  onError: (msg: string) => void;
}) {
  const [edit, setEdit] = useState<Edit>(null);
  const [editError, setEditError] = useState("");
  const [closed, setClosed] = useState<Set<string>>(new Set());

  const known = new Set(folders.map((f) => f.id));
  // 지워진 폴더를 가리키는 학습은 미분류로 센다.
  const folderOf = (s: Study) => (s.folderId && known.has(s.folderId) ? s.folderId : null);
  const countIn = (ids: string[]) => studies.filter((s) => ids.includes(folderOf(s) ?? "")).length;

  const views: { v: TopicView; label: string; icon: IconName; count: number | null }[] = [
    { v: { kind: "all" }, label: "전체 복기", icon: "grid", count: null },
    { v: { kind: "today" }, label: "오늘의 복습", icon: "calendar", count: studies.filter((s) => isDue(s, today)).length },
    { v: { kind: "favorites" }, label: "즐겨찾기", icon: "star", count: null },
    { v: { kind: "unfiled" }, label: "미분류", icon: "inbox", count: studies.filter((s) => !folderOf(s)).length },
  ];

  const sameView = (a: TopicView, b: TopicView) => a.kind === b.kind && (a.kind !== "folder" || (b.kind === "folder" && a.id === b.id));

  function startEdit(e: MouseEvent<HTMLElement>, next: Edit) {
    e.currentTarget.closest("details")?.removeAttribute("open");
    setEditError("");
    setEdit(next);
  }

  function submit(name: string) {
    if (!edit) return;
    const r = edit.kind === "new" ? createFolder(name, edit.parentId) : renameFolder(edit.id, name);
    if (!r.ok) {
      setEditError(r.error);
      return;
    }
    if (edit.kind === "new") {
      setClosed((c) => {
        const n = new Set(c);
        if (edit.parentId) n.delete(edit.parentId);
        return n;
      });
      onView({ kind: "folder", id: r.id });
    }
    setEdit(null);
  }

  function remove(e: MouseEvent<HTMLElement>, f: Folder) {
    e.currentTarget.closest("details")?.removeAttribute("open");
    if (!window.confirm(`‘${f.name}’ 폴더를 지울까요? 안의 학습은 지워지지 않고 미분류로 돌아가요.`)) return;
    const gone = folderIdsWithin(folders, f.id);
    if (!deleteFolder(f.id)) {
      onError("폴더를 지우지 못했어요. 잠시 뒤 다시 시도해 주세요.");
      return;
    }
    if (view.kind === "folder" && gone.includes(view.id)) onView({ kind: "all" });
  }

  // 컴포넌트가 아니라 함수로 둔다: 렌더마다 새 컴포넌트가 되면 입력 중인 이름 상태가 초기화된다.
  function renderFolderRow(f: Folder, depth: 0 | 1, hasChildren: boolean) {
    const selected = view.kind === "folder" && view.id === f.id;
    const isClosed = closed.has(f.id);
    const ids = folderIdsWithin(folders, f.id);
    if (edit?.kind === "rename" && edit.id === f.id) {
      return (
        <li key={f.id} className={depth ? "pl-6" : ""}>
          <NameInput initial={f.name} label="폴더 이름 바꾸기" onSubmit={submit} onCancel={() => setEdit(null)} error={editError} />
        </li>
      );
    }
    return (
      <li key={f.id} className={depth ? "pl-6" : ""}>
        <div className={`group flex items-center rounded-lg ${selected ? "bg-brand-50" : "hover:bg-track/60"}`}>
          {depth === 0 &&
            (hasChildren ? (
              <button
                type="button"
                aria-label={`${f.name} ${isClosed ? "펼치기" : "접기"}`}
                aria-expanded={!isClosed}
                onClick={() =>
                  setClosed((c) => {
                    const n = new Set(c);
                    if (n.has(f.id)) n.delete(f.id);
                    else n.add(f.id);
                    return n;
                  })
                }
                className={`flex size-6 shrink-0 items-center justify-center rounded text-muted ${focusRing}`}
              >
                <span className={`transition-transform ${isClosed ? "" : "rotate-90"}`}>
                  <AppIcon name="chevron" size={14} />
                </span>
              </button>
            ) : (
              <span className="size-6 shrink-0" aria-hidden />
            ))}
          <button
            type="button"
            aria-current={selected ? "true" : undefined}
            onClick={() => onView({ kind: "folder", id: f.id })}
            className={`${rowBase} ${selected ? "font-semibold text-brand-900" : "text-ink"}`}
          >
            <span className="text-brand">
              <AppIcon name="folder" size={16} filled={selected} />
            </span>
            <span className={`min-w-0 flex-1 truncate ${selected || (depth === 0 && hasChildren && !isClosed) ? "font-semibold" : ""}`}>{f.name}</span>
            {(depth === 1 || isClosed || !hasChildren) && (
              <span className="text-[11px] font-medium leading-4 tabular-nums text-muted">{countIn(ids)}</span>
            )}
          </button>
          <details className="relative">
            <summary
              aria-label={`${f.name} 폴더 메뉴`}
              className={`flex size-7 shrink-0 cursor-pointer list-none items-center justify-center rounded-lg text-muted hover:bg-track ${focusRing}`}
            >
              <AppIcon name="dots" size={16} />
            </summary>
            <div className="absolute right-0 z-20 mt-1 flex w-40 flex-col rounded-xl border border-line bg-white p-1 shadow-md">
              {depth === 0 && (
                <button
                  type="button"
                  onClick={(e) => startEdit(e, { kind: "new", parentId: f.id })}
                  className="rounded-lg px-3 py-2 text-left text-[12px] font-semibold leading-4 text-ink hover:bg-surface-2"
                >
                  하위 폴더 추가
                </button>
              )}
              <button
                type="button"
                onClick={(e) => startEdit(e, { kind: "rename", id: f.id })}
                className="rounded-lg px-3 py-2 text-left text-[12px] font-semibold leading-4 text-ink hover:bg-surface-2"
              >
                이름 바꾸기
              </button>
              <button
                type="button"
                onClick={(e) => remove(e, f)}
                className="rounded-lg px-3 py-2 text-left text-[12px] font-semibold leading-4 text-bad-fg hover:bg-bad-bg"
              >
                폴더 삭제
              </button>
            </div>
          </details>
        </div>
      </li>
    );
  }

  const tree = folderTree(folders);

  return (
    <nav aria-label="내 학습 분류" className="flex flex-col gap-6 text-ink">
      <ul className="flex flex-col gap-0.5">
        {views.map(({ v, label, icon, count }) => {
          const on = sameView(view, v);
          return (
            <li key={v.kind}>
              <button
                type="button"
                aria-current={on ? "true" : undefined}
                onClick={() => onView(v)}
                className={`${rowBase} w-full ${on ? "bg-brand-50 font-semibold text-brand-900" : "text-ink hover:bg-track/60"}`}
              >
                <AppIcon name={icon} size={16} />
                <span className="min-w-0 flex-1 truncate">{label}</span>
                {count !== null && count > 0 && <span className="text-[11px] font-medium leading-4 tabular-nums text-muted">{count}</span>}
              </button>
            </li>
          );
        })}
      </ul>

      <div className="border-t border-line" />

      <section aria-label="내 폴더" className="flex flex-col gap-1">
        <div className="flex items-center justify-between px-2">
          <h2 className="text-[12px] font-semibold leading-4 text-muted">내 폴더</h2>
          <button
            type="button"
            aria-label="새 폴더 만들기"
            onClick={(e) => startEdit(e, { kind: "new", parentId: null })}
            className={`flex size-7 items-center justify-center rounded-lg text-muted hover:bg-track ${focusRing}`}
          >
            <AppIcon name="folderPlus" size={16} />
          </button>
        </div>

        {tree.length === 0 && edit?.kind !== "new" ? (
          <p className="px-2 py-1 text-[12px] leading-[18px] text-muted">과목이나 분야별로 폴더를 만들어 학습을 모아 보세요.</p>
        ) : (
          <ul className="flex flex-col gap-0.5">
            {tree.map((root) => (
              <div key={root.id} className="contents">
                {renderFolderRow(root, 0, root.children.length > 0 || (edit?.kind === "new" && edit.parentId === root.id))}
                {!closed.has(root.id) && root.children.map((c) => renderFolderRow(c, 1, false))}
                {!closed.has(root.id) && edit?.kind === "new" && edit.parentId === root.id && (
                  <li className="pl-6">
                    <NameInput initial="" label="하위 폴더 이름" onSubmit={submit} onCancel={() => setEdit(null)} error={editError} />
                  </li>
                )}
              </div>
            ))}
            {edit?.kind === "new" && edit.parentId === null && (
              <li>
                <NameInput initial="" label="새 폴더 이름" onSubmit={submit} onCancel={() => setEdit(null)} error={editError} />
              </li>
            )}
          </ul>
        )}
      </section>

      <div className="border-t border-line" />

      <section aria-label="태그" className="flex flex-col gap-1">
        <h2 className="px-2 text-[12px] font-semibold leading-4 text-muted">태그</h2>
        {tags.length === 0 ? (
          <p className="px-2 py-1 text-[12px] leading-[18px] text-muted">학습을 시작할 때 태그를 붙이면 여기에 모여요.</p>
        ) : (
          <ul className="flex flex-col gap-0.5">
            {tags.map(({ tag }) => {
              const on = hasTag(activeTags, tag);
              return (
                <li key={tag}>
                  <button
                    type="button"
                    aria-pressed={on}
                    onClick={() => onToggleTag(tag)}
                    className={`${rowBase} w-full ${on ? "bg-brand-50 font-semibold text-brand-900" : "text-ink hover:bg-track/60"}`}
                  >
                    <span className="w-4 shrink-0 text-center text-[13px] font-medium leading-[18px] text-brand" aria-hidden>
                      #
                    </span>
                    <span className="min-w-0 flex-1 truncate">{tag}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </nav>
  );
}
