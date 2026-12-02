"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { folderTree, type Folder } from "@/features/folders/folder-store";
import { AppIcon } from "@/shared/ui/icons";

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

type Option = { id: string; label: string; depth: 0 | 1 };

/**
 * 폴더 고르기. 기본 select 대신 앱 스타일의 목록 상자를 쓴다. 상위 폴더 아래에 하위 폴더를 들여써서 보여 준다.
 * 키보드: ↑↓ 이동, Enter/Space 선택, Esc 닫기, 바깥을 누르거나 Tab 으로 나가면 닫힌다.
 */
export function FolderPicker({
  id,
  folders,
  value,
  onChange,
  describedBy,
}: {
  id: string;
  folders: Folder[];
  /** 선택한 폴더 id. 빈 문자열이면 미분류. */
  value: string;
  onChange: (id: string) => void;
  describedBy?: string;
}) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);

  const options: Option[] = [
    { id: "", label: "미분류", depth: 0 },
    ...folderTree(folders).flatMap((r): Option[] => [
      { id: r.id, label: r.name, depth: 0 },
      ...r.children.map((c): Option => ({ id: c.id, label: c.name, depth: 1 })),
    ]),
  ];
  const selected = Math.max(0, options.findIndex((o) => o.id === value));
  const listId = `${id}-list`;

  function show() {
    setActive(selected);
    setOpen(true);
  }

  function pick(i: number) {
    onChange(options[i].id);
    setOpen(false);
  }

  function onKeyDown(e: KeyboardEvent<HTMLButtonElement>) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) return show();
      setActive((a) => (e.key === "ArrowDown" ? Math.min(options.length - 1, a + 1) : Math.max(0, a - 1)));
    } else if (e.key === "Home" || e.key === "End") {
      if (!open) return;
      e.preventDefault();
      setActive(e.key === "Home" ? 0 : options.length - 1);
    } else if ((e.key === "Enter" || e.key === " ") && open) {
      e.preventDefault();
      pick(active);
    } else if (e.key === "Escape" && open) {
      e.preventDefault();
      setOpen(false);
    }
  }

  return (
    <div
      ref={root}
      className="relative"
      onBlur={(e) => {
        if (!root.current?.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <button
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open ? `${id}-opt-${active}` : undefined}
        aria-describedby={describedBy}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={onKeyDown}
        className={`flex w-full items-center gap-2 rounded-xl border bg-white px-4 py-3 text-left text-[14px] leading-5 text-ink hover:bg-surface-2 ${
          open ? "border-brand ring-2 ring-brand/30" : "border-line"
        } ${focusRing}`}
      >
        <span className="text-brand">
          <AppIcon name="folder" size={16} />
        </span>
        <span className="min-w-0 flex-1 truncate">{options[selected].label}</span>
        <span className={`text-muted transition-transform ${open ? "-rotate-90" : "rotate-90"}`}>
          <AppIcon name="chevron" size={16} />
        </span>
      </button>

      {open && (
        <ul
          id={listId}
          role="listbox"
          aria-label="폴더"
          className="absolute left-0 right-0 z-20 mt-1 max-h-64 overflow-y-auto rounded-xl border border-line bg-white p-1 shadow-md"
        >
          {options.map((o, i) => {
            const on = i === selected;
            return (
              <li
                key={o.id || "none"}
                id={`${id}-opt-${i}`}
                role="option"
                aria-selected={on}
                // 클릭이 버튼의 blur 로 목록을 닫아 버리기 전에 선택되도록 mousedown 에서 처리한다.
                onMouseDown={(e) => {
                  e.preventDefault();
                  pick(i);
                }}
                onMouseEnter={() => setActive(i)}
                className={`flex cursor-pointer items-center gap-2 rounded-lg py-2 pr-3 text-[14px] leading-5 ${o.depth ? "pl-9" : "pl-3"} ${
                  i === active ? "bg-brand-50" : ""
                } ${on ? "font-semibold text-brand-900" : "text-ink"}`}
              >
                <span className={on ? "text-brand" : "text-muted"}>
                  <AppIcon name={o.id === "" ? "inbox" : "folder"} size={16} filled={on && o.id !== ""} />
                </span>
                <span className="min-w-0 flex-1 truncate">{o.label}</span>
                {on && <span aria-hidden className="text-[12px] text-brand">✓</span>}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
