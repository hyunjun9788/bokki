/** 랜딩의 모든 CTA가 향하는 곳: 소셜 로그인 화면. */
export const CTA_HREF = "/login";

export const CTA_LABEL = "보끼와 함께 시작하기";

/** CTA 앵커에 펼쳐 쓰는 속성. */
export function ctaLinkProps(): { href: string } {
  return { href: CTA_HREF };
}
