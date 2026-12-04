import type { EvalBasis, EvalItem, EvalResponse, EvalResult } from "@/features/evaluation/types";

/**
 * 평가 결과와 검토 항목 저장소. 로그인·DB 연결 전이라 브라우저(localStorage)에 둔다.
 * 필드는 DB `evaluations` / `review_items` 와 같은 의미로 맞춰 두어, 나중에 저장소만 바꾸면 화면은 그대로 쓴다.
 *
 * AI 제안(보완·확인)은 확정된 오개념이 아니라 검토 대기 항목이다(기획서 5.4). 사용자가 수용·수정·보류·삭제한다.
 * 숫자 점수는 만들지 않는다. 답안·자료 원문은 이벤트 로그로 보내지 않는다(CLAUDE.md).
 */

export type StoredEvaluation = {
  id: string;
  studyId: string;
  attemptId: string;
  basis: EvalBasis;
  modelId: string;
  promptVersion: string;
  result: EvalResult;
  createdAt: number;
};

export type ReviewStatus = "pending" | "accepted" | "edited" | "deferred" | "deleted";
export const REVIEW_STATUSES: readonly ReviewStatus[] = ["pending", "accepted", "edited", "deferred", "deleted"];

export type ReviewKind = "check" | "gap" | "unsure" | "extend";
const REVIEW_KINDS: readonly ReviewKind[] = ["check", "gap", "unsure", "extend"];

export type ReviewItem = {
  id: string;
  studyId: string;
  evaluationId: string;
  attemptId: string;
  /** check: 잘못 이해 / gap: 보완 / unsure: 확인 필요 / extend: 함께 보면 좋은 개념(사용자가 담은 것만) */
  kind: ReviewKind;
  concept?: string;
  why?: string;
  correct?: string;
  text: string;
  basis: EvalBasis;
  evidenceExcerpt: string | null;
  needsTextbookCheck: boolean;
  status: ReviewStatus;
  createdAt: number;
  updatedAt: number;
};

const EVAL_KEY = "bokki:evals:v1";
const ITEM_KEY = "bokki:review-items:v1";
const listeners = new Set<() => void>();

/* ---------- 읽기 ---------- */

export function subscribeEvaluations(onChange: () => void): () => void {
  listeners.add(onChange);
  window.addEventListener("storage", onChange);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onChange);
  };
}

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** useSyncExternalStore 용 문자열 스냅샷(같은 값이면 같은 참조로 비교된다). */
export const getEvaluationsSnapshot = () => read(EVAL_KEY);
export const getReviewItemsSnapshot = () => read(ITEM_KEY);
export const getServerEvaluationSnapshot = (): null => null;

const str = (v: unknown, f = "") => (typeof v === "string" ? v : f);
const num = (v: unknown, f = 0) => (typeof v === "number" && Number.isFinite(v) ? v : f);
const list = (raw: string | null): unknown[] => {
  if (!raw) return [];
  try {
    const v: unknown = JSON.parse(raw);
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
};

export function parseEvaluations(raw: string | null): StoredEvaluation[] {
  return list(raw).flatMap((x): StoredEvaluation[] => {
    if (typeof x !== "object" || x === null) return [];
    const d = x as Record<string, unknown>;
    const result = d.result as EvalResult | undefined;
    if (!str(d.id) || !str(d.studyId) || !str(d.attemptId) || !result || (result.status !== "ok" && result.status !== "withheld")) return [];
    return [
      {
        id: str(d.id),
        studyId: str(d.studyId),
        attemptId: str(d.attemptId),
        basis: d.basis === "general" ? "general" : "material",
        modelId: str(d.modelId),
        promptVersion: str(d.promptVersion),
        result,
        createdAt: num(d.createdAt),
      },
    ];
  });
}

export function parseReviewItems(raw: string | null): ReviewItem[] {
  return list(raw).flatMap((x): ReviewItem[] => {
    if (typeof x !== "object" || x === null) return [];
    const d = x as Record<string, unknown>;
    const status = REVIEW_STATUSES.find((s) => s === d.status);
    if (!str(d.id) || !str(d.studyId) || !str(d.text) || !status) return [];
    return [
      {
        id: str(d.id),
        studyId: str(d.studyId),
        evaluationId: str(d.evaluationId),
        attemptId: str(d.attemptId),
        kind: REVIEW_KINDS.find((k) => k === d.kind) ?? "gap",
        concept: str(d.concept) || undefined,
        why: str(d.why) || undefined,
        correct: str(d.correct) || undefined,
        text: str(d.text),
        basis: d.basis === "general" ? "general" : "material",
        evidenceExcerpt: typeof d.evidenceExcerpt === "string" ? d.evidenceExcerpt : null,
        needsTextbookCheck: d.needsTextbookCheck === true,
        status,
        createdAt: num(d.createdAt),
        updatedAt: num(d.updatedAt),
      },
    ];
  });
}

/* ---------- 쓰기 ---------- */

function write(key: string, value: unknown[]): boolean {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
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

/**
 * 평가 결과를 저장하고, 보완·확인 항목은 검토 대기 항목으로 만든다.
 * 같은 시도의 이전 평가가 있으면 그 평가와 아직 손대지 않은(대기) 항목만 바꿔 넣는다 — 사용자가 처리한 항목은 남긴다.
 */
export function saveEvaluation(studyId: string, attemptId: string, res: EvalResponse, now = Date.now()): boolean {
  const evals = parseEvaluations(getEvaluationsSnapshot());
  const items = parseReviewItems(getReviewItemsSnapshot());
  const previous = evals.filter((e) => e.attemptId === attemptId).map((e) => e.id);

  const evaluation: StoredEvaluation = {
    id: newId(),
    studyId,
    attemptId,
    basis: res.basis,
    modelId: res.modelId,
    promptVersion: res.promptVersion,
    result: res.result,
    createdAt: now,
  };
  const created: ReviewItem[] =
    res.result.status === "ok"
      ? res.result.items
          // 함께 보면 좋은 개념은 자동으로 넣지 않는다(사용자가 담을 때만).
          .filter((i): i is EvalItem & { kind: "check" | "gap" | "unsure" } => i.kind === "check" || i.kind === "gap" || i.kind === "unsure")
          .map((i) => ({
            id: newId(),
            studyId,
            evaluationId: evaluation.id,
            attemptId,
            kind: i.kind,
            text: i.text,
            concept: i.concept,
            why: i.why,
            correct: i.correct,
            basis: res.basis,
            evidenceExcerpt: i.evidenceExcerpt,
            needsTextbookCheck: i.needsTextbookCheck,
            status: "pending" as const,
            createdAt: now,
            updatedAt: now,
          }))
      : [];

  const keptItems = items.filter((i) => !(previous.includes(i.evaluationId) && i.status === "pending"));
  // 다시 확인했을 때, 사용자가 이미 처리한(수용·보류·삭제 등) 항목과 같은 문장은 다시 만들지 않는다.
  // 다시 받은 문장은 달라질 수 있어 개념 이름으로도 비교한다.
  const handled = new Set(keptItems.filter((i) => i.attemptId === attemptId).flatMap((i) => [i.text, ...(i.concept ? [conceptKey(i.concept)] : [])]));
  const fresh = created.filter((i) => !handled.has(i.text) && !(i.concept && handled.has(conceptKey(i.concept))));

  return (
    write(EVAL_KEY, [evaluation, ...evals.filter((e) => e.attemptId !== attemptId)]) &&
    write(ITEM_KEY, [...fresh, ...keptItems])
  );
}

const conceptKey = (concept: string) => `#${concept.replace(/\s/g, "").toLowerCase()}`;

/** '함께 보면 좋은 개념'을 사용자가 복습에 담는다. 같은 학습에 같은 개념이 있으면 다시 만들지 않는다. */
export function addExtension(evaluation: StoredEvaluation, item: EvalItem, now = Date.now()): boolean {
  const items = parseReviewItems(getReviewItemsSnapshot());
  const key = conceptKey(item.concept ?? item.text);
  const same = items.find((i) => i.studyId === evaluation.studyId && i.kind === "extend" && conceptKey(i.concept ?? i.text) === key);
  if (same) return same.status === "deleted" ? updateReviewItem(same.id, { status: "accepted" }, now) : true;
  return write(ITEM_KEY, [
    {
      id: newId(),
      studyId: evaluation.studyId,
      evaluationId: evaluation.id,
      attemptId: evaluation.attemptId,
      kind: "extend",
      text: item.text,
      concept: item.concept,
      why: item.why,
      correct: item.correct,
      basis: item.outsideMaterial ? "general" : evaluation.basis,
      evidenceExcerpt: item.evidenceExcerpt,
      needsTextbookCheck: false,
      status: "accepted",
      createdAt: now,
      updatedAt: now,
    } satisfies ReviewItem,
    ...items,
  ]);
}

/** 검토 항목의 상태(와 필요하면 문구)를 바꾼다. 수정한 항목은 `edited`. */
export function updateReviewItem(id: string, patch: { status: ReviewStatus; text?: string }, now = Date.now()): boolean {
  const items = parseReviewItems(getReviewItemsSnapshot());
  if (!items.some((i) => i.id === id)) return false;
  return write(
    ITEM_KEY,
    items.map((i) => {
      if (i.id !== id) return i;
      const text = patch.text?.trim().slice(0, 300);
      return { ...i, status: patch.status, text: text ? text : i.text, updatedAt: now };
    }),
  );
}

/** 학습을 지우면 그 학습의 평가·검토 항목도 함께 지운다. */
export function removeEvaluationsFor(studyId: string): boolean {
  const evals = parseEvaluations(getEvaluationsSnapshot());
  const items = parseReviewItems(getReviewItemsSnapshot());
  if (!evals.some((e) => e.studyId === studyId) && !items.some((i) => i.studyId === studyId)) return true;
  return write(EVAL_KEY, evals.filter((e) => e.studyId !== studyId)) && write(ITEM_KEY, items.filter((i) => i.studyId !== studyId));
}
