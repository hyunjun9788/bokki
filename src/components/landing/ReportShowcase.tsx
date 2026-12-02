"use client";

import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Container, Eyebrow, SectionTitle } from "./ui";

const TABS = [
  { id: "diagram", label: "다이어그램 피드백" },
  { id: "text", label: "글로 설명" },
  { id: "evidence", label: "자료 근거 대조" },
  { id: "rounds", label: "회차별 변화" },
] as const;

type TabId = (typeof TABS)[number]["id"];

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

function WarnRow({
  short,
  detail,
  page,
  children,
}: {
  short: string;
  detail: string;
  page: string;
  children: ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-xl bg-warn-bg px-2 py-1 text-warn-fg">
      <span className="text-[12px] leading-[18px] tracking-[0.1px]">
        <span className="md:hidden">
          <span className="block text-[11px] font-medium leading-4">{short}</span>
          {children}
        </span>
        <span className="hidden md:inline">{detail}</span>
      </span>
      <span className="hidden shrink-0 text-[11px] font-medium leading-4 md:block">{page}</span>
    </div>
  );
}

/** 선택된 탭에 따라 바뀌는 중앙 카드 본문(예시 데이터) */
function Panel({ tab }: { tab: TabId }) {
  if (tab === "diagram") {
    return (
      <>
        <div className="flex flex-col gap-1 rounded-xl bg-surface p-3">
          <p className="text-[11px] font-medium leading-4 text-muted">
            AI가 읽은 그림 (맞는지 먼저 확인해 주세요)
          </p>
          <p className="text-[12px] leading-[18px] tracking-[0.1px] text-ink">
            바다 → 증발 → 구름 → 비
          </p>
        </div>
        <WarnRow short="보완 · 노트 2쪽" detail="보완: 비가 강을 따라 바다로 돌아오는 부분" page="노트 2쪽">
          비가 강을 따라 바다로 돌아오는 부분이 빠졌어요.
        </WarnRow>
      </>
    );
  }

  if (tab === "text") {
    return (
      <div className="flex flex-col gap-2">
        <div className="rounded-xl bg-ok-bg px-3 py-2 text-[12px] leading-[18px] tracking-[0.1px] text-ok-fg">
          <span className="block text-[11px] font-medium leading-4">잘 설명한 부분</span>
          물이 증발해 구름이 되고 비로 내리는 흐름을 내 말로 잘 풀었어요.
        </div>
        <div className="rounded-xl bg-warn-bg px-3 py-2 text-[12px] leading-[18px] tracking-[0.1px] text-warn-fg">
          <span className="block text-[11px] font-medium leading-4">보완할 부분</span>
          비가 내린 뒤 물이 어디로 가는지는 적지 않았어요. 한 번 더 써 볼까요?
        </div>
      </div>
    );
  }

  if (tab === "evidence") {
    return (
      <div className="flex flex-col gap-2">
        <div className="rounded-xl bg-surface p-3">
          <p className="text-[11px] font-medium leading-4 text-muted">내 답안</p>
          <p className="text-[12px] leading-[18px] tracking-[0.1px] text-ink">
            바닷물이 증발해서 구름이 되고, 비가 된다.
          </p>
        </div>
        <div className="rounded-xl bg-brand-50 p-3">
          <p className="text-[11px] font-medium leading-4 text-brand-900">내 자료 · 노트 2쪽 발췌</p>
          <p className="text-[12px] leading-[18px] tracking-[0.1px] text-ink">
            “내린 비는 강을 따라 다시 바다로 흘러간다.”
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      role="img"
      aria-label="회차별 변화 예시: 1회, 2회, 3회, 오늘 순으로 막대가 높아짐"
      className="flex h-20 items-end justify-between gap-6 border-b border-line"
    >
      {BARS.map((b) => (
        <div key={b.label} className="flex flex-1 flex-col items-center gap-1">
          <div className={`w-full rounded ${b.color}`} style={{ height: b.h }} />
          <span className={`text-[11px] font-medium leading-4 ${b.text}`}>{b.label}</span>
        </div>
      ))}
    </div>
  );
}

function CenterCard({ tab }: { tab: TabId }) {
  return (
    <div className="relative flex flex-col pt-4 md:mx-auto md:w-full md:max-w-[560px] xl:max-w-none">
      <article
        id="report-panel"
        role="tabpanel"
        aria-labelledby={`report-tab-${tab}`}
        className="flex min-h-[260px] flex-col gap-4 rounded-2xl border-2 border-brand bg-white p-[18px] shadow-lg md:p-[26px]"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-col gap-1">
            <p className="text-[11px] font-medium leading-4 text-muted">주제 · 물의 순환</p>
            <h3 className="text-[18px] font-semibold leading-7 tracking-[-0.15px] text-ink md:text-[22px]">
              물의 순환 설명 점검
            </h3>
          </div>
          <span className="shrink-0 rounded-md bg-brand-50 px-2 py-1 text-[11px] font-medium leading-4 text-brand-900">
            잘 설명 3 · 보완 1
          </span>
        </div>

        <Panel tab={tab} />

        <div className="mt-auto flex items-center justify-between border-t border-line pt-[5px] text-[11px] font-medium leading-4">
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
  const [tab, setTab] = useState<TabId>("diagram");
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});

  function onKeyDown(e: KeyboardEvent, index: number) {
    const last = TABS.length - 1;
    let next = index;
    if (e.key === "ArrowRight") next = index === last ? 0 : index + 1;
    else if (e.key === "ArrowLeft") next = index === 0 ? last : index - 1;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = last;
    else return;
    e.preventDefault();
    setTab(TABS[next].id);
    refs.current[TABS[next].id]?.focus();
  }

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

        <div
          role="tablist"
          aria-label="보고서 종류"
          className="flex w-full flex-nowrap items-center gap-1 overflow-x-auto md:w-auto md:flex-wrap md:justify-center"
        >
          {TABS.map((t, i) => {
            const active = t.id === tab;
            return (
              <button
                key={t.id}
                ref={(el) => {
                  refs.current[t.id] = el;
                }}
                id={`report-tab-${t.id}`}
                type="button"
                role="tab"
                aria-selected={active}
                aria-controls="report-panel"
                tabIndex={active ? 0 : -1}
                onClick={() => setTab(t.id)}
                onKeyDown={(e) => onKeyDown(e, i)}
                className={`shrink-0 cursor-pointer rounded-full px-4 py-2 text-[12px] font-semibold leading-4 tracking-[0.2px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                  active ? "bg-brand text-white" : "border border-line bg-white text-muted hover:bg-surface"
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        <div className="grid w-full gap-4 pt-2 xl:grid-cols-[minmax(0,0.85fr)_minmax(0,1.2fr)_minmax(0,0.85fr)]">
          <SideCard
            title="과학 · 광합성"
            basis="근거: 내 자료"
            body="식물이 빛으로 양분을 만드는 과정 중 이산화탄소를 받아들이는 단계가 빠졌어요."
            summary="잘 설명 3 · 보완 1"
            round="2회차"
          />
          <CenterCard tab={tab} />
          <SideCard
            title="한국사 · 조선 건국"
            basis="AI 일반 지식"
            body="건국 과정의 순서는 정확해요. 주요 인물의 역할을 한 번 확인해 보세요."
            summary="잘 설명 5 · 확인 1"
            round="1회차"
          />
        </div>
      </Container>
    </section>
  );
}
