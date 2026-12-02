import {
  pgTable,
  pgEnum,
  uuid,
  text,
  integer,
  jsonb,
  boolean,
  timestamp,
  index,
  uniqueIndex,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";

// ── enums ────────────────────────────────────────────────
/** 평가·질문의 근거 유형: 내 자료 기반 / AI 일반 지식 기반 */
export const basisType = pgEnum("basis_type", ["material", "general"]);
export const questionSource = pgEnum("question_source", [
  "ai_material",
  "ai_general",
  "user",
  "none", // 질문 없이 자유 설명
]);
export const evaluationStatus = pgEnum("evaluation_status", [
  "pending",
  "succeeded",
  "failed",
]);
/** AI 제안은 확정이 아니라 검토 대기 항목 */
export const reviewStatus = pgEnum("review_status", [
  "pending",
  "accepted",
  "edited",
  "deferred",
  "deleted",
]);

const id = () => uuid("id").primaryKey().defaultRandom();
const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

// ── 사용자 ───────────────────────────────────────────────
// 인증 방식 확정 전: 외부 인증 제공자의 사용자 ID를 auth_id 로 연결한다.
export const users = pgTable(
  "users",
  {
    id: id(),
    authId: text("auth_id").notNull(),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("users_auth_id_idx").on(t.authId)],
);

// ── 폴더 ─────────────────────────────────────────────────
/** 사용자가 만드는 분류. 상위/하위 2단계까지(깊이 제한은 앱에서 검사). 폴더를 지우면 하위 폴더도 지워지고, 안의 주제는 미분류가 된다. */
export const folders = pgTable(
  "folders",
  {
    id: id(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    parentId: uuid("parent_id").references((): AnyPgColumn => folders.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
  },
  (t) => [index("folders_user_idx").on(t.userId)],
);

// ── 주제 · 범위 ──────────────────────────────────────────
export const topics = pgTable(
  "topics",
  {
    id: id(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    purpose: text("purpose"), // 선택: 학습 목적
    scope: text("scope"), // 선택: 범위
    mode: basisType("mode").notNull(), // 내 자료 기준 / 자료 없이 시작
    folderId: uuid("folder_id").references(() => folders.id, { onDelete: "set null" }), // 없으면 미분류
    favorite: boolean("favorite").notNull().default(false),
    tags: text("tags").array().notNull().default([]), // 사용자가 붙인 태그(여러 개). 규칙은 features/topics/tags.ts
    createdAt: createdAt(),
  },
  (t) => [index("topics_user_idx").on(t.userId)],
);

// ── 자료 버전 (텍스트) ───────────────────────────────────
export const materialVersions = pgTable(
  "material_versions",
  {
    id: id(),
    topicId: uuid("topic_id").notNull().references(() => topics.id, { onDelete: "cascade" }),
    version: integer("version").notNull(),
    content: text("content").notNull(),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("material_topic_version_idx").on(t.topicId, t.version)],
);

// ── 질문 ─────────────────────────────────────────────────
export const questions = pgTable(
  "questions",
  {
    id: id(),
    topicId: uuid("topic_id").notNull().references(() => topics.id, { onDelete: "cascade" }),
    text: text("text").notNull(),
    source: questionSource("source").notNull(),
    /** 자료 기반 질문의 근거 발췌 */
    evidenceExcerpt: text("evidence_excerpt"),
    materialVersionId: uuid("material_version_id").references(() => materialVersions.id),
    createdAt: createdAt(),
  },
  (t) => [index("questions_topic_idx").on(t.topicId)],
);

// ── 복습 시도 (글 + Excalidraw 장면) ─────────────────────
export const attempts = pgTable(
  "attempts",
  {
    id: id(),
    topicId: uuid("topic_id").notNull().references(() => topics.id, { onDelete: "cascade" }),
    questionId: uuid("question_id").references(() => questions.id, { onDelete: "set null" }),
    /** 이전 시도를 이어 재복습한 경우 */
    previousAttemptId: uuid("previous_attempt_id"),
    answerText: text("answer_text").notNull().default(""),
    /** Excalidraw 편집 가능 장면 데이터 */
    sceneData: jsonb("scene_data"),
    /** 평가 시점 이미지 스냅샷의 객체 저장소 키 (비공개) */
    snapshotKey: text("snapshot_key"),
    /** 복습 중 자료를 열람했는지 */
    materialOpened: boolean("material_opened").notNull().default(false),
    submittedAt: timestamp("submitted_at", { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("attempts_topic_idx").on(t.topicId)],
);

// ── 평가 결과 ────────────────────────────────────────────
export const evaluations = pgTable(
  "evaluations",
  {
    id: id(),
    attemptId: uuid("attempt_id").notNull().references(() => attempts.id, { onDelete: "cascade" }),
    status: evaluationStatus("status").notNull().default("pending"),
    basis: basisType("basis").notNull(),
    materialVersionId: uuid("material_version_id").references(() => materialVersions.id),
    /** AI가 읽은 그림 요소·관계 (사용자가 먼저 검토) */
    drawingInterpretation: jsonb("drawing_interpretation"),
    /** 잘 설명한 부분 / 보완할 부분 / 확인이 필요한 부분 / 다음 질문 */
    feedback: jsonb("feedback"),
    /** 판단 보류 사유 (그림 불명확 등) */
    withheldReason: text("withheld_reason"),
    modelId: text("model_id"),
    promptVersion: text("prompt_version"),
    createdAt: createdAt(),
  },
  (t) => [index("evaluations_attempt_idx").on(t.attemptId)],
);

// ── 검토 항목 (오개념 후보) ──────────────────────────────
export const reviewItems = pgTable(
  "review_items",
  {
    id: id(),
    topicId: uuid("topic_id").notNull().references(() => topics.id, { onDelete: "cascade" }),
    evaluationId: uuid("evaluation_id").references(() => evaluations.id, { onDelete: "set null" }),
    attemptId: uuid("attempt_id").references(() => attempts.id, { onDelete: "set null" }),
    content: text("content").notNull(),
    basis: basisType("basis").notNull(),
    evidenceExcerpt: text("evidence_excerpt"),
    /** 자료 없는 모드: 교재 확인 필요 여부 */
    needsTextbookCheck: boolean("needs_textbook_check").notNull().default(false),
    status: reviewStatus("status").notNull().default("pending"),
    userNote: text("user_note"),
    createdAt: createdAt(),
  },
  (t) => [index("review_items_topic_idx").on(t.topicId)],
);

// ── 복습 일정 ────────────────────────────────────────────
export const reviewSchedules = pgTable(
  "review_schedules",
  {
    id: id(),
    topicId: uuid("topic_id").notNull().references(() => topics.id, { onDelete: "cascade" }),
    sourceAttemptId: uuid("source_attempt_id").references(() => attempts.id, { onDelete: "set null" }),
    dueAt: timestamp("due_at", { withTimezone: true }).notNull(),
    /** 초기 가설: 1일·3일·7일 */
    intervalDays: integer("interval_days").notNull(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    skippedAt: timestamp("skipped_at", { withTimezone: true }),
  },
  (t) => [index("review_schedules_due_idx").on(t.dueAt)],
);

// ── 사용량 이벤트 (원문·개인정보 저장 금지) ──────────────
export const usageEvents = pgTable(
  "usage_events",
  {
    id: id(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    name: text("name").notNull(),
    mode: basisType("mode"),
    /** 비용·지연 등 수치 메타데이터만 */
    meta: jsonb("meta"),
    createdAt: createdAt(),
  },
  (t) => [index("usage_events_name_idx").on(t.name, t.createdAt)],
);
