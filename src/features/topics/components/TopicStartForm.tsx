"use client";

import { useId, useMemo, useState, useSyncExternalStore, type FormEvent, type ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  MATERIAL_MAX_CHARS,
  TITLE_MAX_CHARS,
  getServerTopicDraftSnapshot,
  getTopicDraftSnapshot,
  parseTopicDraft,
  saveTopicDraft,
  subscribeTopicDraft,
  type TopicDraft,
  type TopicMode,
} from "@/features/topics/topic-draft";
import { TagInput } from "@/features/topics/components/TagInput";
import { collectTags } from "@/features/topics/tags";
import { folderTree, getFoldersSnapshot, getServerFoldersSnapshot, parseFolders, subscribeFolders } from "@/features/folders/folder-store";
import { getServerStudiesSnapshot, getStudiesSnapshot, parseStudies, subscribeStudies } from "@/features/review/study-store";

type Errors = Partial<Record<"title" | "mode" | "material" | "save", string>>;

const MODES: {
  value: TopicMode;
  title: string;
  desc: string;
  basis: string;
  criteria: string;
}[] = [
  {
    value: "material",
    title: "내 자료로 시작",
    desc: "강의 노트처럼 가지고 있는 글을 붙여 넣어요.",
    basis: "근거: 내 자료",
    criteria: "등록한 자료를 기준으로 확인해요. 지적마다 원문 발췌를 함께 보여 드려요.",
  },
  {
    value: "general",
    title: "자료 없이 시작",
    desc: "종이책으로 공부했거나 자료가 없어도 주제만으로 시작해요.",
    basis: "근거: AI 일반 지식",
    criteria:
      "교재 기준 평가가 아니에요. 읽으신 책에서 빠졌다고 단정하지 않고, 확인이 필요한 항목으로 제안해요.",
  },
];

const inputClass =
  "w-full rounded-xl border border-line bg-white px-4 py-3 text-[14px] leading-5 text-ink placeholder:text-placeholder focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/30 aria-[invalid=true]:border-bad-fg";

function Field({
  id,
  label,
  hint,
  error,
  required,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-[13px] font-semibold leading-5 text-ink">
        {label}
        {required ? <span className="text-brand"> *</span> : <span className="font-normal text-muted"> (선택)</span>}
      </label>
      {children}
      {hint && !error && <p className="text-[12px] leading-[18px] text-muted">{hint}</p>}
      {error && (
        <p id={`${id}-error`} role="alert" className="text-[12px] leading-[18px] text-bad-fg">
          {error}
        </p>
      )}
    </div>
  );
}

/** 이전에 입력한 주제가 있으면 채워서 보여준다(질문 단계에서 돌아왔을 때). */
export function TopicStartForm() {
  // /topics/new?mode=material | general — '내 학습 주제'의 시작 버튼이 자료 유무를 미리 골라 보낸다.
  const modeParam = useSearchParams().get("mode");
  const presetMode: TopicMode | undefined = modeParam === "material" || modeParam === "general" ? modeParam : undefined;
  // /topics/new?folder=<id> — 폴더 화면의 "이 폴더에 새 학습"이 폴더를 미리 골라 보낸다.
  const presetFolder = useSearchParams().get("folder");
  const raw = useSyncExternalStore(subscribeTopicDraft, getTopicDraftSnapshot, getServerTopicDraftSnapshot);
  const initial = useMemo(() => parseTopicDraft(raw), [raw]);
  return (
    <StartForm key={`${presetMode ?? ""}:${presetFolder ?? ""}:${raw ?? "empty"}`} initial={initial} presetMode={presetMode} presetFolder={presetFolder} />
  );
}

/** presetMode 는 '내 학습 주제'의 시작 버튼에서 넘어온 선택이다. 있으면 이전 초안의 선택보다 앞선다. */
function StartForm({ initial, presetMode, presetFolder }: { initial: TopicDraft | null; presetMode?: TopicMode; presetFolder: string | null }) {
  const router = useRouter();
  const uid = useId();
  const ids = {
    title: `${uid}-title`,
    tags: `${uid}-tags`,
    folder: `${uid}-folder`,
    purpose: `${uid}-purpose`,
    scope: `${uid}-scope`,
    material: `${uid}-material`,
  };

  const [title, setTitle] = useState(initial?.title ?? "");
  const [tags, setTags] = useState<string[]>(initial?.tags ?? []);
  // 이미 쓴 태그를 후보로 보여줘서 같은 이름을 다시 만들지 않게 한다.
  const studiesRaw = useSyncExternalStore(subscribeStudies, getStudiesSnapshot, getServerStudiesSnapshot);
  const tagSuggestions = useMemo(() => collectTags(parseStudies(studiesRaw)).map((t) => t.tag), [studiesRaw]);
  const foldersRaw = useSyncExternalStore(subscribeFolders, getFoldersSnapshot, getServerFoldersSnapshot);
  const folders = useMemo(() => parseFolders(foldersRaw), [foldersRaw]);
  const [folderId, setFolderId] = useState<string>(presetFolder ?? initial?.folderId ?? "");
  // 지워진 폴더를 가리키고 있으면 미분류로 본다.
  const validFolderId = folders.some((f) => f.id === folderId) ? folderId : "";
  const [purpose, setPurpose] = useState(initial?.purpose ?? "");
  const [scope, setScope] = useState(initial?.scope ?? "");
  const [mode, setMode] = useState<TopicMode | null>(presetMode ?? initial?.mode ?? null);
  const [materialText, setMaterialText] = useState(initial?.materialText ?? "");
  const [errors, setErrors] = useState<Errors>({});

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const next: Errors = {};
    const cleanTitle = title.trim();
    if (!cleanTitle) next.title = "무엇을 복습할지 주제를 입력해 주세요.";
    if (!mode) next.mode = "자료가 있는지 선택해 주세요.";
    if (mode === "material" && !materialText.trim()) next.material = "자료로 쓸 글을 붙여 넣어 주세요.";
    if (Object.keys(next).length > 0) {
      setErrors(next);
      return;
    }

    const ok = saveTopicDraft({
      title: cleanTitle,
      // 학습 목적·범위는 자료 없이 시작할 때만 받는다(기획서 3장). 자료 모드에서는 저장하지 않는다.
      purpose: mode === "general" ? purpose.trim() : "",
      scope: mode === "general" ? scope.trim() : "",
      mode: mode as TopicMode,
      tags,
      folderId: validFolderId || null,
      materialText: mode === "material" ? materialText.trim() : "",
      savedAt: Date.now(),
    });
    if (!ok) {
      setErrors({ save: "입력한 내용을 저장하지 못했어요. 잠시 뒤 다시 시도해 주세요." });
      return;
    }
    router.push("/topics/new/questions");
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
      <Field id={ids.title} label="주제" required error={errors.title} hint="예: 세포 호흡, 금리 인상의 파급 경로">
        <input
          id={ids.title}
          type="text"
          value={title}
          maxLength={TITLE_MAX_CHARS}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="복습하고 싶은 주제를 적어 주세요"
          aria-invalid={!!errors.title}
          aria-describedby={errors.title ? `${ids.title}-error` : undefined}
          className={inputClass}
        />
      </Field>

      <Field id={ids.tags} label="태그" hint="과목·시험·단원처럼 나중에 모아 볼 이름을 붙여요. Enter 또는 쉼표로 여러 개를 추가할 수 있어요.">
        <TagInput id={ids.tags} tags={tags} onChange={setTags} suggestions={tagSuggestions} />
      </Field>

      {folders.length > 0 && (
        <Field id={ids.folder} label="폴더" hint="고르지 않으면 미분류에 들어가요. 나중에 옮길 수 있어요.">
          <select id={ids.folder} value={validFolderId} onChange={(e) => setFolderId(e.target.value)} className={inputClass}>
            <option value="">미분류</option>
            {folderTree(folders).flatMap((root) => [
              <option key={root.id} value={root.id}>
                {root.name}
              </option>,
              ...root.children.map((c) => (
                <option key={c.id} value={c.id}>
                  {"  └ "}
                  {c.name}
                </option>
              )),
            ])}
          </select>
        </Field>
      )}

      <fieldset className="flex flex-col gap-2" aria-describedby={errors.mode ? `${uid}-mode-error` : undefined}>
        <legend className="mb-1.5 text-[13px] font-semibold leading-5 text-ink">
          자료가 있나요?<span className="text-brand"> *</span>
        </legend>
        <div className="grid gap-3 md:grid-cols-2">
          {MODES.map((m) => {
            const checked = mode === m.value;
            return (
              <label
                key={m.value}
                className={`flex cursor-pointer flex-col gap-2 rounded-2xl border-2 bg-white p-4 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand ${
                  checked ? "border-brand shadow-sm" : "border-line hover:border-chip-2"
                }`}
              >
                <span className="flex items-start gap-3">
                  <input
                    type="radio"
                    name="mode"
                    value={m.value}
                    checked={checked}
                    onChange={() => {
                      setMode(m.value);
                      setErrors((prev) => ({ ...prev, mode: undefined }));
                    }}
                    className="mt-0.5 size-4 shrink-0 accent-brand"
                  />
                  <span className="flex flex-col gap-0.5">
                    <span className="text-[14px] font-semibold leading-5 text-ink">{m.title}</span>
                    <span className="text-[12px] leading-[18px] tracking-[0.1px] text-muted">{m.desc}</span>
                  </span>
                </span>
                <span className="mt-auto flex flex-col gap-1 rounded-xl bg-surface px-3 py-2">
                  <span className="text-[11px] font-medium leading-4 text-brand">{m.basis}</span>
                  <span className="text-[12px] leading-[18px] tracking-[0.1px] text-ink">{m.criteria}</span>
                </span>
              </label>
            );
          })}
        </div>
        {errors.mode && (
          <p id={`${uid}-mode-error`} role="alert" className="text-[12px] leading-[18px] text-bad-fg">
            {errors.mode}
          </p>
        )}
      </fieldset>

      {mode === "material" && (
        <Field
          id={ids.material}
          label="참고 자료"
          required
          error={errors.material}
          hint="텍스트만 붙여 넣을 수 있어요. 등록한 자료는 복습 중에는 기본적으로 가려져요."
        >
          <textarea
            id={ids.material}
            value={materialText}
            maxLength={MATERIAL_MAX_CHARS}
            onChange={(e) => setMaterialText(e.target.value)}
            rows={9}
            placeholder="강의 노트나 교재의 글을 붙여 넣어 주세요"
            aria-invalid={!!errors.material}
            aria-describedby={errors.material ? `${ids.material}-error` : undefined}
            className={`${inputClass} resize-y`}
          />
          <p className="text-right text-[11px] leading-4 text-muted" aria-live="polite">
            {materialText.length.toLocaleString()} / {MATERIAL_MAX_CHARS.toLocaleString()}자
          </p>
        </Field>
      )}

      {mode !== "material" && (
        <details open={!!(initial?.purpose || initial?.scope)} className="group rounded-2xl border border-line bg-white">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 rounded-2xl px-4 py-3 text-[13px] font-semibold leading-5 text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
            <span>
              학습 목적과 범위 <span className="font-normal text-muted">(선택)</span>
            </span>
            <span aria-hidden className="text-muted transition-transform group-open:rotate-180">
              ▾
            </span>
          </summary>
          <div className="flex flex-col gap-4 border-t border-line px-4 py-4">
            <Field id={ids.purpose} label="학습 목적" hint="예: 개인 공부, 대학 시험, 자격증, 업무 공부">
              <input
                id={ids.purpose}
                type="text"
                value={purpose}
                maxLength={100}
                onChange={(e) => setPurpose(e.target.value)}
                className={inputClass}
              />
            </Field>
            <Field id={ids.scope} label="범위" hint="주제 안에서 복습할 부분을 구체적인 이름으로 적어요. 책의 장·쪽 번호는 AI가 알 수 없어요. 예: 주제가 ‘세포 호흡’이면 → ‘해당 과정부터 TCA 회로까지’">
              <input
                id={ids.scope}
                type="text"
                value={scope}
                maxLength={100}
                onChange={(e) => setScope(e.target.value)}
                placeholder="예: 해당 과정부터 TCA 회로까지"
                className={inputClass}
              />
            </Field>
            <p className="text-[12px] leading-[18px] text-muted">
              비워 두면 일반적인 개념·관계·과정을 묻는 질문을 보여 드려요. 질문이 맞지 않으면 다음 단계에서 고치거나 직접 쓸 수 있어요.
            </p>
          </div>
        </details>
      )}

      {errors.save && (
        <p role="alert" className="text-[12px] leading-[18px] text-bad-fg">
          {errors.save}
        </p>
      )}

      <div className="flex justify-end">
        <button
          type="submit"
          className="rounded-full bg-brand px-6 py-2.5 text-[14px] font-semibold leading-5 tracking-[0.1px] text-white shadow-md hover:bg-brand-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          질문 고르러 가기
        </button>
      </div>
    </form>
  );
}
