import { saveEvaluation } from "@/features/evaluation/evaluation-store";
import type { EvalRequest, EvalResponse } from "@/features/evaluation/types";
import type { Study, StudyAttempt } from "@/features/review/study-store";

/**
 * 진행 중이거나 실패한 평가 요청. 화면 밖(모듈)에 두어, 팝업을 떠나 앱 안의 다른 화면으로 가도 요청이 이어지고
 * 같은 시도를 두 번 보내지 않는다. 새로고침하거나 창을 닫으면 사라진다.
 */
export type EvalRequestState = { attemptId: string; studyId: string; title: string; status: "pending" | "failed"; message: string };

const EMPTY: readonly EvalRequestState[] = [];
let states: readonly EvalRequestState[] = EMPTY;
const running = new Map<string, Promise<string>>();
const listeners = new Set<() => void>();

export function subscribeEvalRequests(onChange: () => void): () => void {
  listeners.add(onChange);
  return () => listeners.delete(onChange);
}
export const getEvalRequestsSnapshot = () => states;
export const getServerEvalRequestsSnapshot = () => EMPTY;

function set(attemptId: string, next: EvalRequestState | null) {
  states = [...states.filter((s) => s.attemptId !== attemptId), ...(next ? [next] : [])];
  listeners.forEach((l) => l());
}

async function send(study: Study, attempt: StudyAttempt): Promise<string> {
  const body: EvalRequest = {
    basis: study.mode,
    title: study.title,
    question: attempt.question ?? study.question.text,
    answerText: attempt.answerText.trim(),
    materialText: study.mode === "material" ? study.materialText : "",
  };
  try {
    const res = await fetch("/api/evaluate", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const data: unknown = await res.json().catch(() => null);
    if (!res.ok) {
      const msg = typeof data === "object" && data !== null && "error" in data && typeof data.error === "string" ? data.error : "";
      return msg || "평가하지 못했어요. 쓴 내용은 그대로 남아 있어요. 잠시 뒤 다시 시도해 주세요.";
    }
    return saveEvaluation(study.id, attempt.id, data as EvalResponse) ? "" : "결과를 저장하지 못했어요. 저장 공간을 확인한 뒤 다시 시도해 주세요.";
  } catch {
    return "연결하지 못했어요. 쓴 내용은 그대로 남아 있어요. 잠시 뒤 다시 시도해 주세요.";
  }
}

/** 평가를 요청해 저장한다. 성공하면 빈 문자열, 실패하면 사용자에게 보여 줄 안내를 돌려준다. */
export function requestEvaluation(study: Study, attempt: StudyAttempt): Promise<string> {
  const current = running.get(attempt.id);
  if (current) return current;
  const base = { attemptId: attempt.id, studyId: study.id, title: study.title };
  set(attempt.id, { ...base, status: "pending", message: "" });
  const task = send(study, attempt).then((message) => {
    running.delete(attempt.id);
    set(attempt.id, message ? { ...base, status: "failed", message } : null);
    return message;
  });
  running.set(attempt.id, task);
  return task;
}
