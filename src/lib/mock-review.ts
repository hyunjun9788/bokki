import type { basisType, reviewStatus } from "@/db/schema";

/**
 * 복습 홈 화면용 예시 데이터. DB·로그인 연결 전까지만 쓴다.
 * 필드는 DB 스키마(topics / review_schedules / review_items)와 같은 의미로 맞춰 두었다.
 * 날짜는 렌더링 시점에 계산하지 않고 표시용 문구로 고정한다(정적 렌더링 유지).
 */
export type Basis = (typeof basisType.enumValues)[number];
export type ItemStatus = (typeof reviewStatus.enumValues)[number];

export type DueTone = "now" | "today" | "soon";

export type TodayReview = {
  id: string;
  title: string;
  basis: Basis;
  due: string;
  tone: DueTone;
  hint: string;
};

export type RecentTopic = {
  id: string;
  title: string;
  basis: Basis;
  attempts: number;
  when: string;
  thumb: "tree" | "layers";
};

/** AI 제안 = 확정된 오개념이 아니라 검토 대기 항목 */
export type RecheckItem = {
  id: string;
  title: string;
  note: string;
  basis: Basis;
  status: ItemStatus;
};

export const TODAY_REVIEWS: TodayReview[] = [
  {
    id: "r1",
    title: "URL 입력 후 과정",
    basis: "general",
    due: "오늘 복습",
    tone: "now",
    hint: "DNS부터 화면에 그려지기까지 순서를 그려 보세요.",
  },
  {
    id: "r2",
    title: "HTTP와 TCP",
    basis: "material",
    due: "오늘 안에",
    tone: "today",
    hint: "두 프로토콜의 역할과 동작 흐름을 정리해 보세요.",
  },
  {
    id: "r3",
    title: "OS 프로세스",
    basis: "general",
    due: "내일",
    tone: "soon",
    hint: "상태 전이와 전환 과정을 중심으로 떠올려 보세요.",
  },
];

export const RECENT_TOPICS: RecentTopic[] = [
  { id: "t1", title: "데이터베이스 인덱스", basis: "material", attempts: 3, when: "2일 전", thumb: "tree" },
  { id: "t2", title: "HTTP와 TCP 핵심 개념", basis: "general", attempts: 2, when: "4일 전", thumb: "layers" },
];

export const RECHECK_ITEMS: RecheckItem[] = [
  {
    id: "c1",
    title: "트랜잭션의 격리 수준",
    note: "수준별 차이를 설명에서 확인해 보면 좋겠어요.",
    basis: "general",
    status: "pending",
  },
  {
    id: "c2",
    title: "프로세스와 스레드의 차이",
    note: "자원 공유 관점이 답안에 빠져 있을 수 있어요.",
    basis: "material",
    status: "pending",
  },
];

export const BASIS_LABEL: Record<Basis, string> = {
  material: "근거: 내 자료",
  general: "근거: AI 일반 지식",
};
