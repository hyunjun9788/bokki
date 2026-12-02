/**
 * 랜딩의 모든 CTA가 향하는 "비공개 테스트 참여 신청" 한 곳.
 *
 * 신청은 외부 폼(구글 폼 등)으로 받는다. 이메일을 우리 DB에 저장하지 않으므로
 * 수집·이용 동의 문구와 문의처는 그 폼 안에 넣는다.
 * TODO: 폼을 만든 뒤 아래 URL 을 채운다. 비어 있으면 CTA 는 #start 섹션으로 이동하고,
 *       그곳에는 "신청 링크 준비 중" 상태가 표시된다.
 */
export const TEST_SIGNUP_URL = "";

export const CTA_LABEL = "비공개 테스트 신청하기";

/** CTA 앵커에 펼쳐 쓰는 속성. 외부 링크면 새 탭, 아니면 페이지 내 #start 로 이동. */
export function ctaLinkProps(): { href: string; target?: string; rel?: string } {
  return TEST_SIGNUP_URL
    ? { href: TEST_SIGNUP_URL, target: "_blank", rel: "noopener noreferrer" }
    : { href: "#start" };
}
