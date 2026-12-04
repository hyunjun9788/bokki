-- 초기 스키마. Drizzle 마이그레이션(drizzle/0000_sturdy_romulus.sql, 0001_topic_folders_tags.sql)을 그대로 옮겼다.
-- 이후 스키마 변경은 V2__... 처럼 새 파일로만 추가한다(이미 적용된 파일은 고치지 않는다).

CREATE TYPE "public"."basis_type" AS ENUM('material', 'general');
CREATE TYPE "public"."evaluation_status" AS ENUM('pending', 'succeeded', 'failed');
CREATE TYPE "public"."question_source" AS ENUM('ai_material', 'ai_general', 'user', 'none');
CREATE TYPE "public"."review_status" AS ENUM('pending', 'accepted', 'edited', 'deferred', 'deleted');
CREATE TABLE "attempts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"topic_id" uuid NOT NULL,
	"question_id" uuid,
	"previous_attempt_id" uuid,
	"answer_text" text DEFAULT '' NOT NULL,
	"scene_data" jsonb,
	"snapshot_key" text,
	"material_opened" boolean DEFAULT false NOT NULL,
	"submitted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE "evaluations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"attempt_id" uuid NOT NULL,
	"status" "evaluation_status" DEFAULT 'pending' NOT NULL,
	"basis" "basis_type" NOT NULL,
	"material_version_id" uuid,
	"drawing_interpretation" jsonb,
	"feedback" jsonb,
	"withheld_reason" text,
	"model_id" text,
	"prompt_version" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE "material_versions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"topic_id" uuid NOT NULL,
	"version" integer NOT NULL,
	"content" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE "questions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"topic_id" uuid NOT NULL,
	"text" text NOT NULL,
	"source" "question_source" NOT NULL,
	"evidence_excerpt" text,
	"material_version_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE "review_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"topic_id" uuid NOT NULL,
	"evaluation_id" uuid,
	"attempt_id" uuid,
	"content" text NOT NULL,
	"basis" "basis_type" NOT NULL,
	"evidence_excerpt" text,
	"needs_textbook_check" boolean DEFAULT false NOT NULL,
	"status" "review_status" DEFAULT 'pending' NOT NULL,
	"user_note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE "review_schedules" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"topic_id" uuid NOT NULL,
	"source_attempt_id" uuid,
	"due_at" timestamp with time zone NOT NULL,
	"interval_days" integer NOT NULL,
	"completed_at" timestamp with time zone,
	"skipped_at" timestamp with time zone
);

CREATE TABLE "topics" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"title" text NOT NULL,
	"purpose" text,
	"scope" text,
	"mode" "basis_type" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE "usage_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid,
	"name" text NOT NULL,
	"mode" "basis_type",
	"meta" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"auth_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);

ALTER TABLE "attempts" ADD CONSTRAINT "attempts_topic_id_topics_id_fk" FOREIGN KEY ("topic_id") REFERENCES "public"."topics"("id") ON DELETE cascade ON UPDATE no action;
ALTER TABLE "attempts" ADD CONSTRAINT "attempts_question_id_questions_id_fk" FOREIGN KEY ("question_id") REFERENCES "public"."questions"("id") ON DELETE set null ON UPDATE no action;
ALTER TABLE "evaluations" ADD CONSTRAINT "evaluations_attempt_id_attempts_id_fk" FOREIGN KEY ("attempt_id") REFERENCES "public"."attempts"("id") ON DELETE cascade ON UPDATE no action;
ALTER TABLE "evaluations" ADD CONSTRAINT "evaluations_material_version_id_material_versions_id_fk" FOREIGN KEY ("material_version_id") REFERENCES "public"."material_versions"("id") ON DELETE no action ON UPDATE no action;
ALTER TABLE "material_versions" ADD CONSTRAINT "material_versions_topic_id_topics_id_fk" FOREIGN KEY ("topic_id") REFERENCES "public"."topics"("id") ON DELETE cascade ON UPDATE no action;
ALTER TABLE "questions" ADD CONSTRAINT "questions_topic_id_topics_id_fk" FOREIGN KEY ("topic_id") REFERENCES "public"."topics"("id") ON DELETE cascade ON UPDATE no action;
ALTER TABLE "questions" ADD CONSTRAINT "questions_material_version_id_material_versions_id_fk" FOREIGN KEY ("material_version_id") REFERENCES "public"."material_versions"("id") ON DELETE no action ON UPDATE no action;
ALTER TABLE "review_items" ADD CONSTRAINT "review_items_topic_id_topics_id_fk" FOREIGN KEY ("topic_id") REFERENCES "public"."topics"("id") ON DELETE cascade ON UPDATE no action;
ALTER TABLE "review_items" ADD CONSTRAINT "review_items_evaluation_id_evaluations_id_fk" FOREIGN KEY ("evaluation_id") REFERENCES "public"."evaluations"("id") ON DELETE set null ON UPDATE no action;
ALTER TABLE "review_items" ADD CONSTRAINT "review_items_attempt_id_attempts_id_fk" FOREIGN KEY ("attempt_id") REFERENCES "public"."attempts"("id") ON DELETE set null ON UPDATE no action;
ALTER TABLE "review_schedules" ADD CONSTRAINT "review_schedules_topic_id_topics_id_fk" FOREIGN KEY ("topic_id") REFERENCES "public"."topics"("id") ON DELETE cascade ON UPDATE no action;
ALTER TABLE "review_schedules" ADD CONSTRAINT "review_schedules_source_attempt_id_attempts_id_fk" FOREIGN KEY ("source_attempt_id") REFERENCES "public"."attempts"("id") ON DELETE set null ON UPDATE no action;
ALTER TABLE "topics" ADD CONSTRAINT "topics_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
ALTER TABLE "usage_events" ADD CONSTRAINT "usage_events_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
CREATE INDEX "attempts_topic_idx" ON "attempts" USING btree ("topic_id");
CREATE INDEX "evaluations_attempt_idx" ON "evaluations" USING btree ("attempt_id");
CREATE UNIQUE INDEX "material_topic_version_idx" ON "material_versions" USING btree ("topic_id","version");
CREATE INDEX "questions_topic_idx" ON "questions" USING btree ("topic_id");
CREATE INDEX "review_items_topic_idx" ON "review_items" USING btree ("topic_id");
CREATE INDEX "review_schedules_due_idx" ON "review_schedules" USING btree ("due_at");
CREATE INDEX "topics_user_idx" ON "topics" USING btree ("user_id");
CREATE INDEX "usage_events_name_idx" ON "usage_events" USING btree ("name","created_at");
CREATE UNIQUE INDEX "users_auth_id_idx" ON "users" USING btree ("auth_id");

CREATE TABLE "folders" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"name" text NOT NULL,
	"parent_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);

ALTER TABLE "topics" ADD COLUMN "folder_id" uuid;
ALTER TABLE "topics" ADD COLUMN "favorite" boolean DEFAULT false NOT NULL;
ALTER TABLE "topics" ADD COLUMN "tags" text[] DEFAULT '{}' NOT NULL;
ALTER TABLE "folders" ADD CONSTRAINT "folders_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
ALTER TABLE "folders" ADD CONSTRAINT "folders_parent_id_folders_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."folders"("id") ON DELETE cascade ON UPDATE no action;
CREATE INDEX "folders_user_idx" ON "folders" USING btree ("user_id");
ALTER TABLE "topics" ADD CONSTRAINT "topics_folder_id_folders_id_fk" FOREIGN KEY ("folder_id") REFERENCES "public"."folders"("id") ON DELETE set null ON UPDATE no action;
