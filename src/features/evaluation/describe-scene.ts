/**
 * Excalidraw 장면(JSON)을 AI 에게 보낼 짧은 구조 설명으로 바꾼다. 텍스트·도형·화살표의 연결과 방향을 담는다.
 * 손글씨·자유형 그림은 여기서 알 수 없어 개수만 적고, 내용은 함께 보내는 이미지로 읽는다.
 */

type El = Record<string, unknown> & { id: string; type: string };

const SHAPES: Record<string, string> = { rectangle: "사각형", ellipse: "원", diamond: "마름모", frame: "프레임" };
const oneLine = (s: unknown) => (typeof s === "string" ? s.replace(/\s+/g, " ").trim().slice(0, 120) : "");
const boundId = (v: unknown) => (typeof v === "object" && v !== null ? ((v as { elementId?: unknown }).elementId as string | undefined) : undefined);

export function describeScene(elements: readonly unknown[], maxChars: number): string {
  const els = elements.filter((e): e is El => typeof e === "object" && e !== null && typeof (e as El).type === "string" && (e as El).isDeleted !== true);
  const labels = new Map<string, string>(); // 도형·화살표 안에 쓴 글
  for (const e of els) {
    if (e.type === "text" && typeof e.containerId === "string") labels.set(e.containerId, oneLine(e.originalText ?? e.text));
  }

  const names = new Map<string, string>();
  const shapes: string[] = [];
  for (const e of els) {
    const kind = SHAPES[e.type];
    if (!kind) continue;
    const name = `S${names.size + 1}`;
    names.set(e.id, name);
    const label = labels.get(e.id) || oneLine(e.name);
    shapes.push(`${name} ${kind}${label ? ` "${label}"` : " (글 없음)"}`);
  }
  const texts = els.filter((e) => e.type === "text" && typeof e.containerId !== "string");
  texts.forEach((e, i) => names.set(e.id, `T${i + 1}`));

  const links: string[] = [];
  for (const e of els) {
    if (e.type !== "arrow" && e.type !== "line") continue;
    const from = names.get(boundId(e.startBinding) ?? "") ?? "?";
    const to = names.get(boundId(e.endBinding) ?? "") ?? "?";
    const head = e.endArrowhead ? true : false;
    const tail = e.startArrowhead ? true : false;
    const mark = head && tail ? "↔" : head ? "→" : tail ? "←" : "—";
    const label = labels.get(e.id);
    links.push(`${from} ${mark} ${to}${label ? ` "${label}"` : ""}`);
  }

  const freedraw = els.filter((e) => e.type === "freedraw").length;
  const images = els.filter((e) => e.type === "image").length;
  const lines = [
    shapes.length ? `[도형]\n${shapes.join("\n")}` : "",
    texts.length ? `[글상자]\n${texts.map((e, i) => `T${i + 1} "${oneLine(e.originalText ?? e.text)}"`).join("\n")}` : "",
    links.length ? `[연결] (? 는 어디에도 붙지 않은 끝)\n${links.join("\n")}` : "",
    freedraw ? `손으로 그린 획 ${freedraw}개 (이미지에서 읽을 것)` : "",
    images ? `붙여 넣은 그림 ${images}개 (이미지에서 읽을 것)` : "",
  ];
  return lines.filter(Boolean).join("\n").slice(0, maxChars);
}
