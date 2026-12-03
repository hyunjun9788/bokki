import type { AnswerDoc, SceneSnapshot } from "@/features/attempts/attempt-draft";
import type { QuestionDraft } from "@/features/questions/question-draft";
import type { TopicDraft, TopicMode } from "@/features/topics/topic-draft";
import { parseTags } from "@/features/topics/tags";
import { removeEvaluationsFor } from "@/features/evaluation/evaluation-store";

/**
 * 완료한 학습(주제 + 질문 + 시도 기록 + 복습 일정) 저장소.
 *
 * 로그인·DB 연결 전이라 브라우저(localStorage)에 둔다. 필드는 DB topics / questions / attempts / review_schedules 와
 * 같은 의미로 맞춰 두어, 나중에 저장소만 DB 로 바꾸면 화면은 그대로 쓸 수 있다.
 *
 * - 작성 원문·그림·자료는 이벤트 로그로 보내지 않는다(CLAUDE.md).
 * - 복습 간격 1·3·7일은 검증된 알고리즘이 아니라 초기 운영 가설이다(기획서 5.4). 사용자가 바꾸거나 건너뛸 수 있다.
 * - localStorage 는 용량이 작다(약 5MB). 그림 이미지가 많으면 저장이 실패할 수 있어 모든 쓰기는 성공 여부를 돌려준다.
 */

/** 복습 간격(일). 첫 작성 완료 후 1일 → 3일 → 7일. */
export const INTERVAL_DAYS = [1, 3, 7] as const;
const DAY_MS = 86_400_000;
const KEY = "bokki:studies:v1";

/** 한 번의 시도(작성)에서 저장하는 내용 */
export type AttemptPayload = {
  /** 서식을 뺀 순수 글자. AI 평가에는 이것만 보낸다. */
  answerText: string;
  answerDoc: AnswerDoc | null;
  scene: SceneSnapshot | null;
  /** 그림 없이 글로만 설명 */
  textOnly: boolean;
  /** 자료를 열람했는지(기획서 3장) */
  materialOpened: boolean;
  /** 재복습에서 이전 답을 열어 봤는지(기획서 5.4: 이전 답은 기본으로 가린다) */
  previousAnswerOpened: boolean;
  /** AI 가 제안한 다음 질문으로 다시 설명한 경우 그 질문. 없으면 학습의 원래 질문 */
  question?: string;
};

export type StudyAttempt = AttemptPayload & {
  id: string;
  createdAt: number;
  completedAt: number;
};

export type StudySchedule = {
  /** INTERVAL_DAYS 의 위치 */
  step: number;
  /** 복습 예정일(그날 0시) */
  dueAt: number;
  status: "active" | "done";
};

export type StudyQuestion = Pick<QuestionDraft, "text" | "source" | "evidenceExcerpt" | "edited">;

export type Study = {
  id: string;
  title: string;
  purpose: string;
  scope: string;
  mode: TopicMode;
  /** 사용자가 붙인 태그(여러 개) */
  tags: string[];
  /** 들어 있는 폴더. 없으면 미분류 */
  folderId: string | null;
  /** 즐겨찾기 */
  favorite: boolean;
  materialText: string;
  question: StudyQuestion;
  attempts: StudyAttempt[];
  /** 재복습을 쓰던 중 저장한 임시 시도(자동 저장) */
  draft: AttemptPayload | null;
  schedule: StudySchedule | null;
  createdAt: number;
  updatedAt: number;
};

/* ---------- 날짜 ---------- */

export function dayStart(ts: number): number {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** now 로부터 days 일 뒤의 그날 0시 */
export function dueAtAfter(now: number, days: number): number {
  return dayStart(now + days * DAY_MS);
}

/** 오늘 기준 며칠 남았는지(오늘 0, 내일 1, 지난 것은 음수) */
export function daysUntilDue(schedule: StudySchedule, now: number): number {
  return Math.round((dayStart(schedule.dueAt) - dayStart(now)) / DAY_MS);
}

export function isDue(study: Study, now: number): boolean {
  return study.schedule?.status === "active" && daysUntilDue(study.schedule, now) <= 0;
}

export function isUpcoming(study: Study, now: number): boolean {
  return study.schedule?.status === "active" && daysUntilDue(study.schedule, now) > 0;
}

/* ---------- 구독(useSyncExternalStore) ---------- */

const listeners = new Set<() => void>();

export function subscribeStudies(onChange: () => void): () => void {
  listeners.add(onChange);
  window.addEventListener("storage", onChange);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onChange);
  };
}

/** 문자열은 같은 값이면 같은 참조로 비교되므로 스냅샷으로 안전하다. */
export function getStudiesSnapshot(): string | null {
  try {
    return window.localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function getServerStudiesSnapshot(): null {
  return null;
}

/* ---------- 읽기(검증) ---------- */

const SOURCES = ["ai_material", "ai_general", "user", "none"] as const;

function str(v: unknown, fallback = ""): string {
  return typeof v === "string" ? v : fallback;
}
function num(v: unknown, fallback = 0): number {
  return typeof v === "number" && Number.isFinite(v) ? v : fallback;
}

function parsePayload(v: unknown): AttemptPayload | null {
  if (typeof v !== "object" || v === null) return null;
  const d = v as Record<string, unknown>;
  const scene = d.scene as Record<string, unknown> | null | undefined;
  return {
    answerText: str(d.answerText),
    answerDoc:
      typeof d.answerDoc === "object" && d.answerDoc !== null && !Array.isArray(d.answerDoc)
        ? (d.answerDoc as AnswerDoc)
        : null,
    scene:
      scene && Array.isArray(scene.elements)
        ? { elements: scene.elements, files: (scene.files as Record<string, unknown>) ?? {} }
        : null,
    textOnly: d.textOnly === true,
    materialOpened: d.materialOpened === true,
    previousAnswerOpened: d.previousAnswerOpened === true,
    question: typeof d.question === "string" && d.question ? d.question : undefined,
  };
}

function parseStudy(v: unknown): Study | null {
  if (typeof v !== "object" || v === null) return null;
  const d = v as Record<string, unknown>;
  if (typeof d.id !== "string" || typeof d.title !== "string") return null;
  if (d.mode !== "material" && d.mode !== "general") return null;

  const q = (d.question ?? {}) as Record<string, unknown>;
  const source = SOURCES.includes(q.source as (typeof SOURCES)[number]) ? (q.source as StudyQuestion["source"]) : "none";

  const attempts: StudyAttempt[] = Array.isArray(d.attempts)
    ? d.attempts.flatMap((a): StudyAttempt[] => {
        const p = parsePayload(a);
        const r = a as Record<string, unknown>;
        if (!p || typeof r.id !== "string") return [];
        return [{ ...p, id: r.id, createdAt: num(r.createdAt), completedAt: num(r.completedAt) }];
      })
    : [];

  const s = d.schedule as Record<string, unknown> | null | undefined;
  const schedule: StudySchedule | null =
    s && (s.status === "active" || s.status === "done")
      ? {
          step: Math.min(Math.max(Math.trunc(num(s.step)), 0), INTERVAL_DAYS.length - 1),
          dueAt: num(s.dueAt),
          status: s.status,
        }
      : null;

  return {
    id: d.id,
    title: d.title,
    purpose: str(d.purpose),
    scope: str(d.scope),
    mode: d.mode,
    tags: parseTags(d.tags),
    folderId: typeof d.folderId === "string" ? d.folderId : null,
    favorite: d.favorite === true,
    materialText: str(d.materialText),
    question: {
      text: str(q.text),
      source,
      evidenceExcerpt: typeof q.evidenceExcerpt === "string" ? q.evidenceExcerpt : null,
      edited: q.edited === true,
    },
    attempts,
    draft: parsePayload(d.draft),
    schedule,
    createdAt: num(d.createdAt),
    updatedAt: num(d.updatedAt),
  };
}

export function parseStudies(raw: string | null): Study[] {
  if (!raw) return [];
  try {
    const v: unknown = JSON.parse(raw);
    if (!Array.isArray(v)) return [];
    return v.flatMap((x) => {
      const s = parseStudy(x);
      return s ? [s] : [];
    });
  } catch {
    return [];
  }
}

export function getStudy(id: string): Study | null {
  return parseStudies(getStudiesSnapshot()).find((s) => s.id === id) ?? null;
}

/* ---------- 쓰기 ---------- */

function write(list: Study[]): boolean {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    // 저장 공간 부족(그림 이미지가 큰 경우 등) — 호출한 쪽이 실패를 안내한다.
    return false;
  }
  listeners.forEach((l) => l());
  return true;
}

function update(id: string, fn: (s: Study) => Study): boolean {
  const list = parseStudies(getStudiesSnapshot());
  if (!list.some((s) => s.id === id)) return false;
  return write(list.map((s) => (s.id === id ? fn(s) : s)));
}

const newId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

/** 다음 복습 단계로 넘긴다. 마지막 단계(7일)를 마치면 일정을 끝낸다. */
function advance(schedule: StudySchedule | null, now: number): StudySchedule | null {
  if (!schedule || schedule.status !== "active") return schedule;
  const next = schedule.step + 1;
  if (next >= INTERVAL_DAYS.length) return { ...schedule, status: "done" };
  return { step: next, dueAt: dueAtAfter(now, INTERVAL_DAYS[next]), status: "active" };
}

/** 처음 쓴 설명을 완료하면 학습을 만들고, 1일 뒤 복습을 예약한다. 성공하면 id, 실패하면 null. */
export function createStudy(topic: TopicDraft, question: QuestionDraft, first: AttemptPayload, now = Date.now()): string | null {
  const id = newId();
  const study: Study = {
    id,
    title: topic.title,
    purpose: topic.purpose,
    scope: topic.scope,
    mode: topic.mode,
    tags: topic.tags,
    folderId: topic.folderId,
    favorite: false,
    materialText: topic.materialText,
    question: {
      text: question.text,
      source: question.source,
      evidenceExcerpt: question.evidenceExcerpt,
      edited: question.edited,
    },
    attempts: [{ ...first, id: newId(), createdAt: now, completedAt: now }],
    draft: null,
    schedule: { step: 0, dueAt: dueAtAfter(now, INTERVAL_DAYS[0]), status: "active" },
    createdAt: now,
    updatedAt: now,
  };
  return write([study, ...parseStudies(getStudiesSnapshot())]) ? id : null;
}

/** 재복습 작성 중 자동 저장 */
export function saveStudyDraft(id: string, payload: AttemptPayload, now = Date.now()): boolean {
  return update(id, (s) => ({ ...s, draft: payload, updatedAt: now }));
}

/** 재복습 시도를 완료하고 다음 복습 단계로 넘긴다. */
export function completeReview(id: string, payload: AttemptPayload, now = Date.now()): boolean {
  return update(id, (s) => ({
    ...s,
    attempts: [...s.attempts, { ...payload, id: newId(), createdAt: s.draft ? s.updatedAt : now, completedAt: now }],
    draft: null,
    schedule: advance(s.schedule, now),
    updatedAt: now,
  }));
}

/** 이번 복습을 건너뛰고 다음 단계로 넘긴다. */
export function skipReview(id: string, now = Date.now()): boolean {
  return update(id, (s) => ({ ...s, schedule: advance(s.schedule, now), updatedAt: now }));
}

/** 복습 일정을 days 일 뒤로 바꾼다(끝난 일정도 다시 켠다). */
export function rescheduleReview(id: string, days: number, now = Date.now()): boolean {
  return update(id, (s) => ({
    ...s,
    schedule: { step: s.schedule?.step ?? INTERVAL_DAYS.length - 1, dueAt: dueAtAfter(now, days), status: "active" },
    updatedAt: now,
  }));
}

/** 주제의 태그를 통째로 바꾼다. */
export function updateStudyTags(id: string, tags: string[], now = Date.now()): boolean {
  return update(id, (s) => ({ ...s, tags: parseTags(tags), updatedAt: now }));
}

/** 학습을 폴더로 옮긴다(null 이면 미분류). */
export function moveStudy(id: string, folderId: string | null, now = Date.now()): boolean {
  return update(id, (s) => ({ ...s, folderId, updatedAt: now }));
}

export function toggleFavorite(id: string, now = Date.now()): boolean {
  return update(id, (s) => ({ ...s, favorite: !s.favorite, updatedAt: now }));
}

/** 폴더가 지워질 때, 그 안의 학습을 미분류로 돌린다. */
export function unassignFolders(folderIds: string[]): boolean {
  const set = new Set(folderIds);
  const list = parseStudies(getStudiesSnapshot());
  if (!list.some((s) => s.folderId && set.has(s.folderId))) return true;
  return write(list.map((s) => (s.folderId && set.has(s.folderId) ? { ...s, folderId: null } : s)));
}

export function deleteStudy(id: string): boolean {
  if (!write(parseStudies(getStudiesSnapshot()).filter((s) => s.id !== id))) return false;
  // 이 학습의 평가·검토 항목도 함께 지운다.
  return removeEvaluationsFor(id);
}

/* ---------- 표시용 ---------- */

/** 다음 복습까지 남은 날을 말로 */
export function dueLabel(study: Study, today: number): string {
  if (!study.schedule || study.schedule.status !== "active") return "복습 일정 끝";
  const d = daysUntilDue(study.schedule, today);
  if (d < 0) return `${-d}일 지남`;
  if (d === 0) return "오늘";
  if (d === 1) return "내일";
  return `${d}일 뒤`;
}

/** 며칠 전인지 말로 */
export function agoLabel(ts: number, today: number): string {
  const d = Math.round((today - dayStart(ts)) / DAY_MS);
  if (d <= 0) return "오늘";
  if (d === 1) return "어제";
  return `${d}일 전`;
}

/** 마지막으로 완료한 시도 */
export function lastAttempt(study: Study): StudyAttempt | null {
  return study.attempts.length > 0 ? study.attempts[study.attempts.length - 1] : null;
}

/** 마지막 시도가 글 / 그림 / 둘 다 중 무엇인지 */
export function attemptFormat(a: AttemptPayload | null): "text" | "drawing" | "both" | "empty" {
  if (!a) return "empty";
  const hasText = a.answerText.trim().length > 0;
  const hasDrawing = !a.textOnly && (a.scene?.elements.length ?? 0) > 0;
  if (hasText && hasDrawing) return "both";
  if (hasDrawing) return "drawing";
  return hasText ? "text" : "empty";
}

export function hasContent(p: AttemptPayload): boolean {
  return attemptFormat(p) !== "empty";
}

/* ---------- 오늘(그날 0시) ---------- */

/**
 * 화면이 "오늘"을 알기 위한 외부 스토어. 렌더링 중에 Date.now() 를 직접 부르지 않고 useSyncExternalStore 로 읽는다.
 * 같은 날에는 같은 값을 돌려주므로 불필요하게 다시 그리지 않는다. 탭으로 돌아오면 날짜가 바뀌었는지 다시 확인한다.
 */
export function subscribeToday(onChange: () => void): () => void {
  const check = () => onChange();
  document.addEventListener("visibilitychange", check);
  window.addEventListener("focus", check);
  return () => {
    document.removeEventListener("visibilitychange", check);
    window.removeEventListener("focus", check);
  };
}

export function getTodaySnapshot(): number {
  return dayStart(Date.now());
}

export function getServerTodaySnapshot(): number {
  return 0;
}
