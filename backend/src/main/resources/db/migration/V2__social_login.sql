-- 소셜 로그인(카카오·구글). users.auth_id 는 "<provider>:<제공자 사용자 id>" 형식으로 채운다.
-- 이메일은 받지 않는다. 화면에 보일 표시 이름만 저장한다(개인정보 최소 수집).

ALTER TABLE "users" ADD COLUMN "provider" text;
ALTER TABLE "users" ADD COLUMN "display_name" text;
ALTER TABLE "users" ADD COLUMN "last_login_at" timestamp with time zone;
