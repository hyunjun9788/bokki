// Excalidraw 글꼴을 우리 서버(public/excalidraw-assets)에서 제공하기 위해 복사한다. (기획서 8장: 글꼴 자산 확인)
// 외부 CDN 으로 글꼴을 요청하지 않게 하고, 저장소에는 커밋하지 않는다(.gitignore).
// 13MB 인 중국어 글꼴(Xiaolai)은 한국어 서비스에 필요 없어 제외한다.
import { cpSync, existsSync, mkdirSync, rmSync } from "node:fs";
import { basename } from "node:path";

const src = "node_modules/@excalidraw/excalidraw/dist/prod/fonts";
const dest = "public/excalidraw-assets/fonts";
const SKIP = new Set(["Xiaolai"]);

if (!existsSync(src)) {
  console.warn("[excalidraw-assets] 패키지가 없어 건너뜁니다. npm install 후 다시 실행하세요.");
  process.exit(0);
}
rmSync(dest, { recursive: true, force: true });
mkdirSync(dest, { recursive: true });
cpSync(src, dest, { recursive: true, filter: (p) => !SKIP.has(basename(p)) });
console.log("[excalidraw-assets] 글꼴 복사 완료 →", dest);
