# bokki — AI 복습 웹 서비스

기획서: @REQUIREMENT.md  ·  Next.js 규칙: @AGENTS.md

## 스택
모노레포: 루트 = 프론트(Next.js), `backend/` = API 서버(Spring Boot)
- 프론트: Next.js 16 (App Router) · TypeScript · Tailwind · Excalidraw. AI 평가·질문 생성(`src/server/ai`)도 Next 서버에 둔다.
- 백엔드: Java 21 · Spring Boot 4 · Gradle · JPA · Flyway · PostgreSQL. 계정·저장·사용자별 접근 통제를 맡는다.
- 연결: Next 가 `/api/v1/**` 를 `BACKEND_URL`(기본 `http://localhost:8080`)로 넘긴다(`next.config.ts` rewrites).
- 개발 실행: `docker compose up -d` → `cd backend && ./gradlew bootRun`(기동 시 Flyway 가 마이그레이션 적용) → `npm run dev`
- DB 스키마는 Flyway 만 바꾼다: `backend/src/main/resources/db/migration/V<n>__<설명>.sql` 새 파일로 추가하고, 이미 적용된 파일은 고치지 않는다.
- 배포 목표: AWS (RDS PostgreSQL, S3). 코드는 표준 PostgreSQL 기준으로 유지한다.

## 브랜치 전략
- `main`: 항상 빌드·타입검사가 통과하는 상태. 직접 커밋하지 않고 PR로만 병합한다.
- 작업 브랜치는 `main`에서 분기한다: `feat/<주제>`, `fix/<주제>`, `chore/<주제>`, `docs/<주제>`
  - 예: `feat/topic-start`, `feat/excalidraw-editor`, `fix/autosave-conflict`
- 브랜치 하나는 기능 하나(기획서 6장 개발 우선순위 단위)로 작게 유지한다.
- 병합은 squash가 아니라 의미 있는 커밋을 보존하는 merge를 기본으로 한다.

## 커밋 규칙 (Conventional Commits)
`<type>(<scope>): <한국어 또는 영어 요약>` — 요약은 한 줄, 마침표 없음.
- type: `feat` `fix` `refactor` `docs` `chore` `test` `style` `perf`
- scope 예: `db` `auth` `topic` `question` `editor` `eval` `review` `landing`
- 커밋 하나는 하나의 논리적 변경만 담는다. 스키마 변경 시 마이그레이션 파일을 같은 커밋에 포함한다.
- `.env*`(`.env.example` 제외), 키, 사용자 자료 원문은 커밋하지 않는다.
- 커밋 전 `npx tsc --noEmit`와 `npm run lint`를 통과시킨다. `backend/`를 바꿨으면 `cd backend && ./gradlew test`도 통과시킨다.

## 제품 원칙 (코드에 반영할 것)
- 평가·질문에는 항상 근거 유형(자료 기반 / AI 일반 지식 기반)을 기록·표시한다.
- 숫자 점수를 만들지 않는다. AI 제안은 검토 대기 항목이며 사용자가 수용·수정·보류·삭제한다.
- 이벤트 로그에 원문·개인정보를 넣지 않는다.
