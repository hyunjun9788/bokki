import { Container, Eyebrow, SectionTitle } from "./ui";

const TABS = ["다이어그램 피드백", "글로 설명", "자료 근거 대조", "회차별 변화"];

function SideCard({
  title,
  basis,
  body,
  summary,
  round,
}: {
  title: string;
  basis: string;
  body: string;
  summary: string;
  round: string;
}) {
  return (
    <article className="hidden flex-col gap-2 self-center rounded-2xl border border-line bg-surface p-[17px] xl:flex">
      <div className="flex items-center justify-between">
        <h3 className="text-[12px] font-semibold leading-4 tracking-[0.2px] text-ink">{title}</h3>
        <span className="text-[11px] font-medium leading-4 text-muted">{basis}</span>
      </div>
      <p className="text-[12px] leading-[18px] tracking-[0.1px] text-muted">{body}</p>
      <div className="flex items-center justify-between border-t border-line pt-[5px]">
        <span className="text-[11px] font-medium leading-4 text-brand">{summary}</span>
        <span className="text-[12px] leading-[18px] tracking-[0.1px] text-muted">{round}</span>
      </div>
    </article>
  );
}

const BARS = [
  { label: "1회", h: 24, color: "bg-chip", text: "text-muted" },
  { label: "2회", h: 36, color: "bg-chip", text: "text-muted" },
  { label: "3회", h: 44, color: "bg-brand-50", text: "text-muted" },
  { label: "오늘", h: 56, color: "bg-brand", text: "text-brand" },
];

function CenterCard() {
  return (
    <div className="relative flex flex-col pt-4 md:mx-auto md:w-full md:max-w-[560px] xl:max-w-none">
      <article className="flex flex-col gap-4 rounded-2xl border-2 border-brand bg-white p-[18px] shadow-lg md:p-[26px]">
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-col gap-1">
            <p className="text-[11px] font-medium leading-4 text-muted">주제 · 금리 인상의 파급 경로</p>
            <h3 className="text-[18px] font-semibold leading-7 tracking-[-0.15px] text-ink md:text-[22px]">
              파급 경로 설명 점검
            </h3>
          </div>
          <span className="shrink-0 rounded-md bg-brand-50 px-2 py-1 text-[11px] font-medium leading-4 text-brand-900">
            잘 설명 4 · 보완 1
          </span>
        </div>

        {/* 회차별 막대 — 첫 회차부터 오늘까지의 설명 변화(예시) */}
        <div
          role="img"
          aria-label="회차별 변화 예시: 1회, 2회, 3회, 오늘 순으로 막대가 높아짐"
          className="hidden h-20 items-end justify-between gap-6 border-b border-line md:flex"
        >
          {BARS.map((b) => (
            <div key={b.label} className="flex flex-1 flex-col items-center gap-1">
              <div className={`w-full rounded ${b.color}`} style={{ height: b.h }} />
              <span className={`text-[11px] font-medium leading-4 ${b.text}`}>{b.label}</span>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between gap-2 rounded-xl bg-warn-bg px-2 py-1 text-warn-fg">
          <span className="text-[12px] leading-[18px] tracking-[0.1px]">
            <span className="md:hidden">
              <span className="block text-[11px] font-medium leading-4">보완 · 노트 3쪽</span>
              원화 가치 상승으로 수입 물가가 내려가는 경로가 빠졌어요.
            </span>
            <span className="hidden md:inline">보완: 환율 상승 → 수입 물가 하락 경로</span>
          </span>
          <span className="hidden shrink-0 text-[11px] font-medium leading-4 md:block">노트 3쪽</span>
        </div>

        <div className="flex items-center justify-between border-t border-line pt-[5px] text-[11px] font-medium leading-4">
          <span className="text-muted">AI 그림 해석 먼저 확인</span>
          <span className="text-brand">수용 · 보류 · 이의 제기</span>
        </div>
      </article>
      <span className="absolute left-1/2 top-0 -translate-x-1/2 whitespace-nowrap rounded-full bg-brand px-4 py-1.5 text-[11px] font-medium leading-4 text-white shadow-sm">
        내 강의 노트 기준 피드백
      </span>
    </div>
  );
}

export function ReportShowcase() {
  return (
    <section id="report" className="border-b border-line bg-white px-4 pb-[49px] pt-8 md:pt-12 xl:px-0">
      <Container className="flex flex-col items-center gap-6">
        <header className="flex max-w-[576px] flex-col items-center gap-1 text-center">
          <Eyebrow>Active Recall Report</Eyebrow>
          <SectionTitle>AI 복습 분석 보고서</SectionTitle>
          <p className="text-[14px] leading-5 text-muted">
            내가 설명한 글과 그림에서 잘 설명한 핵심부터 빠진 개념, 근거 원문까지 깔끔하게 정리해 드려요.
          </p>
        </header>

        {/* 보고서 종류 안내 칩 (선택 동작 없음 — 후속 구현 시 탭으로 전환) */}
        <ul className="hidden flex-wrap items-center justify-center gap-1 md:flex" aria-label="보고서 종류">
          {TABS.map((t, i) => (
            <li
              key={t}
              className={
                i === 0
                  ? "rounded-full bg-brand px-4 py-2 text-[12px] font-semibold leading-4 tracking-[0.2px] text-white"
                  : "rounded-full border border-line bg-white px-[17px] py-[9px] text-[12px] font-semibold leading-4 tracking-[0.2px] text-muted"
              }
            >
              {t}
            </li>
          ))}
        </ul>

        <div className="grid w-full gap-4 pt-2 xl:grid-cols-[minmax(0,0.85fr)_minmax(0,1.2fr)_minmax(0,0.85fr)]">
          <SideCard
            title="생물학 · 광합성"
            basis="근거: 내 자료"
            body="빛 반응과 캘빈 회로 연결 중 이산화탄소 고정 단계가 비어 있어요."
            summary="잘 설명 3 · 보완 1"
            round="2회차"
          />
          <CenterCard />
          <SideCard
            title="DB · B-트리 인덱스"
            basis="AI 일반 지식"
            body="리프 노드 연결 구조는 정확해요. 페이지 분할 조건을 확인해 보세요."
            summary="잘 설명 5 · 확인 1"
            round="1회차"
          />
        </div>

        <div className="hidden items-center gap-1 md:flex" aria-hidden>
          <span className="size-2 rounded-full bg-line" />
          <span className="h-2 w-5 rounded-full bg-brand" />
          <span className="size-2 rounded-full bg-line" />
        </div>
      </Container>
    </section>
  );
}
