"use client";

import type { JSONContent } from "@tiptap/core";
import { CharacterCount, Placeholder } from "@tiptap/extensions";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "next/image";
import { useEffect, useRef, useState, type ReactNode } from "react";

export type RichTextChange = {
  /** 서식을 포함한 문서(저장용) */
  doc: JSONContent;
  /** 서식을 뺀 순수 글자(AI 평가·글자 수 계산용) */
  text: string;
};

/** 순수 글자로만 저장된 이전 작성물을 에디터 문서로 바꾼다. */
export function docFromPlainText(text: string): JSONContent | null {
  if (!text) return null;
  return {
    type: "doc",
    content: text.split("\n").map((line) => (line ? { type: "paragraph", content: [{ type: "text", text: line }] } : { type: "paragraph" })),
  };
}

function inlineText(node: JSONContent): string {
  if (node.type === "text") return node.text ?? "";
  if (node.type === "hardBreak") return "\n";
  return (node.content ?? []).map(inlineText).join("");
}

function blockLines(node: JSONContent, indent: string): string[] {
  if (node.type === "bulletList" || node.type === "orderedList") {
    return (node.content ?? []).flatMap((item, i) => {
      const marker = node.type === "bulletList" ? "- " : `${i + 1}. `;
      const lines = (item.content ?? []).flatMap((child) => blockLines(child, indent + "  "));
      if (lines.length === 0) return [indent + marker.trim()];
      return [indent + marker + lines[0].trimStart(), ...lines.slice(1)];
    });
  }
  const text = inlineText(node);
  return [indent ? indent + text : text];
}

/**
 * 문서를 AI 평가에 보낼 순수 글자로 바꾼다. 서식은 없애고, 목록은 '- ' '1. ' 표시로 구조만 남긴다.
 * (editor.getText() 는 블록마다 빈 줄을 끼워 넣어 목록이 지저분해진다.)
 */
export function docToPlainText(doc: JSONContent): string {
  return (doc.content ?? [])
    .flatMap((node) => blockLines(node, ""))
    .join("\n")
    .replace(/\n+$/, "");
}

// 복습 답안에 필요한 서식만 허용한다. 링크·코드·인용·구분선은 끄고, 붙여 넣은 내용도 이 범위 밖은 버려진다.
const extensions = (placeholder: string, limit: number) => [
  StarterKit.configure({
    heading: { levels: [2, 3] },
    link: false,
    code: false,
    codeBlock: false,
    blockquote: false,
    horizontalRule: false,
    strike: false,
    underline: false,
  }),
  Placeholder.configure({ placeholder }),
  CharacterCount.configure({ limit }),
];

type Cmd = { label: string; title: string; icon?: string; divider?: boolean; active: (e: Editor) => boolean; run: (e: Editor) => void };

const COMMANDS: Cmd[] = [
  { label: "제목", title: "제목", active: (e) => e.isActive("heading", { level: 2 }), run: (e) => e.chain().focus().toggleHeading({ level: 2 }).run() },
  { label: "소제목", title: "소제목", active: (e) => e.isActive("heading", { level: 3 }), run: (e) => e.chain().focus().toggleHeading({ level: 3 }).run() },
  { label: "굵게", icon: "bold", divider: true, title: "굵게 (Ctrl+B)", active: (e) => e.isActive("bold"), run: (e) => e.chain().focus().toggleBold().run() },
  { label: "기울임", icon: "italic", title: "기울임 (Ctrl+I)", active: (e) => e.isActive("italic"), run: (e) => e.chain().focus().toggleItalic().run() },
  { label: "목록", icon: "list", divider: true, title: "글머리 목록", active: (e) => e.isActive("bulletList"), run: (e) => e.chain().focus().toggleBulletList().run() },
  { label: "번호", icon: "ordered", title: "번호 목록", active: (e) => e.isActive("orderedList"), run: (e) => e.chain().focus().toggleOrderedList().run() },
];

export function RichTextEditor({
  initialDoc,
  maxChars,
  placeholder,
  onChange,
  footer,
  readOnly = false,
}: {
  initialDoc: JSONContent | null;
  maxChars: number;
  placeholder: string;
  onChange: (change: RichTextChange) => void;
  /** 입력 영역 아래에 붙는 안내 줄 */
  footer?: ReactNode;
  readOnly?: boolean;
}) {
  const editorRef = useRef<Editor | null>(null);
  const [overflowed, setOverflowed] = useState(false);

  const editor = useEditor({
    extensions: extensions(placeholder, maxChars),
    content: initialDoc ?? undefined,
    // 이 컴포넌트는 브라우저에서만 그려지므로(WriteLoader, ssr:false) 바로 만들어도 된다.
    immediatelyRender: true,
    onCreate: ({ editor: e }) => {
      editorRef.current = e;
    },
    editorProps: {
      // 한도를 넘는 글을 붙여넣으면 통째로 무시되지 않고, 남은 글자 수만큼만 들어가게 한다.
      handlePaste: (_view, event) => {
        const e = editorRef.current;
        if (!e) return false;
        const text = event.clipboardData?.getData("text/plain") ?? "";
        const remaining = maxChars - e.storage.characterCount.characters();
        if (text.length <= remaining) return false;
        event.preventDefault();
        if (remaining > 0) {
          const nodes = text
            .slice(0, remaining)
            .split("\n")
            .flatMap((line, i) => [...(i > 0 ? [{ type: "hardBreak" }] : []), ...(line ? [{ type: "text", text: line }] : [])]);
          e.commands.insertContent(nodes);
        }
        setOverflowed(true);
        return true;
      },
      attributes: {
        role: "textbox",
        "aria-multiline": "true",
        "aria-label": "내 설명",
        class: "bokki-prose h-full min-h-[228px] md:min-h-[360px] p-4 text-[14px] leading-[22.75px] md:p-8 md:text-[16px] md:leading-[26px] text-ink focus:outline-none",
      },
    },
    onUpdate: ({ editor: e }) => {
      const doc = e.getJSON();
      setOverflowed(false);
      onChange({ doc, text: docToPlainText(doc) });
    },
  });

  // 툴바 버튼의 눌림 상태를 커서 위치에 맞춰 갱신한다.
  const activeStates = useEditorState({
    editor,
    selector: ({ editor: e }) => (e ? COMMANDS.map((c) => c.active(e)) : COMMANDS.map(() => false)),
  });

  useEffect(() => {
    // 두 번째 인자 false: 잠금을 바꿀 때 onUpdate 를 부르지 않는다.
    editor?.setEditable(!readOnly, false);
  }, [editor, readOnly]);

  if (!editor) return null;

  return (
    <div className="flex h-[48dvh] min-h-[300px] flex-col overflow-hidden bg-white focus-within:ring-2 focus-within:ring-inset focus-within:ring-brand/30 md:h-[60dvh] md:min-h-[420px]">
      <div role="toolbar" aria-label="글 서식" className="flex flex-wrap items-center gap-1 border-b border-line bg-surface px-4 py-1 md:px-6">
        {COMMANDS.map((c, i) => (
          <span key={c.label} className="flex items-center gap-1">
          {c.divider && <span aria-hidden className="mx-1 hidden h-4 w-px bg-line md:block" />}
          <button
            type="button"
            aria-label={c.label}
            title={c.title}
            aria-pressed={activeStates[i]}
            disabled={readOnly}
            // 눌러도 에디터의 선택이 풀리지 않게 한다.
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => c.run(editor)}
            className={`flex h-8 items-center gap-1 rounded-md px-1 text-[11px] font-medium leading-4 focus-visible:outline-2 md:px-2 md:text-[12px] md:font-semibold focus-visible:outline-2 focus-visible:outline-brand ${
              activeStates[i] ? "bg-brand-50 text-brand-900" : "text-muted hover:bg-surface-2"
            }`}
          >
            {c.icon && <Image src={`/write/${c.icon}-16.svg`} alt="" width={16} height={16} />}
            <span className={c.icon ? "hidden md:inline" : ""}>{c.label}</span>
          </button>
          </span>
        ))}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto" onClick={() => editor.chain().focus().run()}>
        <EditorContent editor={editor} className="h-full" />
      </div>
      {footer}
      {overflowed && (
        <p role="status" className="border-t border-line bg-warn-bg px-4 py-1.5 text-[12px] leading-[18px] text-warn-fg">
          글자 수 한도({maxChars.toLocaleString()}자)에 닿아서 붙여넣은 글의 일부만 들어갔어요.
        </p>
      )}
    </div>
  );
}
