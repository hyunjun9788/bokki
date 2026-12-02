/**
 * 주제 태그. 사용자가 직접 붙이는 자유 분류(과목·시험·단원 등)이며 고정된 목록은 없다.
 * 특정 전공으로 대상을 제한하지 않는다는 기획서 원칙에 따라 이름은 사용자가 정한다.
 * DB 의 topics.tags(text[]) 와 같은 모양이다.
 */

export const TAG_MAX_CHARS = 20;
export const TAG_MAX_COUNT = 10;

/** 앞의 '#'과 겹친 공백을 정리하고 길이를 제한한다. */
export function normalizeTag(raw: string): string {
  return raw.replace(/^#+/, "").replace(/\s+/g, " ").trim().slice(0, TAG_MAX_CHARS);
}

/** 태그를 더한다. 비었거나, 이미 있거나(대소문자 무시), 개수 제한을 넘으면 그대로 돌려준다. */
export function addTag(tags: string[], raw: string): string[] {
  const tag = normalizeTag(raw);
  if (!tag || tags.length >= TAG_MAX_COUNT) return tags;
  const key = tag.toLowerCase();
  if (tags.some((t) => t.toLowerCase() === key)) return tags;
  return [...tags, tag];
}

/** 저장된 값(알 수 없는 형태)에서 올바른 태그 목록만 꺼낸다. */
export function parseTags(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  return v.reduce<string[]>((acc, x) => (typeof x === "string" ? addTag(acc, x) : acc), []);
}

/** 여러 주제에서 쓰인 태그와 개수. 많이 쓴 순, 같으면 가나다순. */
export function collectTags(items: { tags: string[] }[]): { tag: string; count: number }[] {
  const map = new Map<string, { tag: string; count: number }>();
  for (const s of items) {
    for (const tag of s.tags) {
      const key = tag.toLowerCase();
      const cur = map.get(key);
      if (cur) cur.count += 1;
      else map.set(key, { tag, count: 1 });
    }
  }
  return [...map.values()].sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag, "ko"));
}

export const hasTag = (tags: string[], tag: string): boolean => tags.some((t) => t.toLowerCase() === tag.toLowerCase());
