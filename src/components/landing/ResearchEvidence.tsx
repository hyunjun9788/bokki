import { Asset, Container, Eyebrow, SectionTitle } from "./ui";

/*
 * ⚠ 검증 필요 (기획서 14장: 연구 수치를 쓰려면 대상·비교 조건·측정 시점·한계를 확인한다)
 * 아래 카드의 수치(82%/34%, 68%/42%)와 Rozenblit & Keil (2002) 인용은 Figma 시안 그대로이며
 * 원 논문 값으로 확인되지 않았다. 출시 전에 근거를 확인하거나 일러스트 표기로 바꾼다.
 */

function Chart({ children, label }: { children: React.ReactNode; label: string }) {
  return (
    <div role="img" aria-label={label} className="relative h-[120.14px] w-[275px] max-w-full overflow-hidden">
      {children}
    </div>
  );
}

function ChartText({
  children,
  left,
  top,
  w,
  className = "text-muted",
}: {
  children: React.ReactNode;
  left: number;
  top: number;
  w: number;
  className?: string;
}) {
  return (
    <span
      className={`absolute whitespace-nowrap text-[12.515px] leading-[15px] ${className}`}
      style={{ left, top, width: w }}
    >
      {children}
    </span>
  );
}

function CardHead({ title, source }: { title: string; source: string }) {
  return (
    <div className="flex flex-col gap-1">
      <h3 className="text-base font-semibold leading-[22px] text-ink">{title}</h3>
      <p className="text-[11px] font-medium leading-4 text-muted">출처: {source}</p>
    </div>
  );
}

function Takeaway({ children }: { children: React.ReactNode }) {
  return (
    <>
      <span className="relative size-4">
        <Asset name="research-arrow" />
      </span>
      <p className="w-full rounded-full bg-brand px-4 py-3 text-center text-[12px] font-semibold leading-4 tracking-[0.2px] text-white shadow-sm">
        {children}
      </p>
    </>
  );
}

export function ResearchEvidence() {
  return (
    <section id="principle" className="relative border-b border-line bg-white px-4 pb-[49px] pt-8 md:pt-12 xl:px-0">
      <div className="absolute inset-x-0 bottom-0 hidden h-56 border-t border-line bg-surface xl:block" aria-hidden />
      <Container className="relative flex flex-col gap-6">
        <header className="flex flex-col gap-1">
          <Eyebrow>Learning Science Research</Eyebrow>
          <SectionTitle>
            <span className="md:hidden">보끼와 복기, 왜 필요할까요?</span>
            <span className="hidden md:inline">보끼와 복기, 왜 이렇게 설계했을까요?</span>
          </SectionTitle>
          <p className="hidden text-[14px] leading-5 text-muted md:block">
            세 가지 학습 인지 연구에서 확인된 원리를 바탕으로,
            <br />
            읽는 공부가 아닌 꺼내는 복습 흐름을 만들었어요.
          </p>
        </header>

        <div className="grid gap-6 xl:grid-cols-3">
          {/* 카드 1 */}
          <div className="hidden flex-col items-center gap-2 md:flex">
            <article className="flex w-full flex-col gap-4 rounded-2xl border border-line bg-white p-[25px] shadow-sm">
              <CardHead title="설명 깊이의 착각" source="Rozenblit & Keil (2002)" />
              <Chart label="설명 전 체감 82%, 설명 후 실제 34%를 비교한 막대 그래프">
                <div className="absolute inset-[16.67%_61.82%_22.92%_12.73%]">
                  <Asset name="research-c1-0" />
                </div>
                <ChartText left={57.22} top={3.02} w={25.7}>82%</ChartText>
                <ChartText left={39.91} top={98.13} w={60.4}>설명 전 체감</ChartText>
                <div className="absolute inset-[45.83%_12.73%_22.92%_61.82%]">
                  <Asset name="research-c1-1" />
                </div>
                <ChartText left={192.08} top={35.56} w={26.3} className="text-brand">34%</ChartText>
                <ChartText left={175.06} top={98.13} w={60.4} className="text-ink">설명 후 실제</ChartText>
              </Chart>
            </article>
            <Takeaway>직접 설명해야 빈틈이 보여요</Takeaway>
          </div>

          {/* 카드 2 — 모바일에도 노출 */}
          <div className="flex flex-col items-center gap-2">
            <article className="flex w-full flex-col gap-4 rounded-2xl border border-line bg-white p-[25px] shadow-sm md:gap-[52.14px]">
              <div className="flex items-start justify-between gap-2">
                <CardHead title="자료 없는 인출 연습" source="Karpicke & Blunt (2011)" />
              </div>
              <div className="flex flex-col gap-2 py-1">
                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between text-[12px] leading-[18px] tracking-[0.1px]">
                    <span className="text-ink">백지 인출 연습</span>
                    <span className="text-[11px] font-medium text-brand">68%</span>
                  </div>
                  <div className="h-3 rounded-full bg-track">
                    <div className="h-3 rounded-full bg-brand" style={{ width: "68%" }} />
                  </div>
                </div>
                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between text-[12px] leading-[18px] tracking-[0.1px]">
                    <span className="text-muted">반복 읽기 · 필기</span>
                    <span className="text-[11px] font-medium text-muted">42%</span>
                  </div>
                  <div className="h-3 rounded-full bg-track">
                    <div className="h-3 rounded-full bg-muted" style={{ width: "42%" }} />
                  </div>
                </div>
              </div>
            </article>
            <Takeaway>안 보고 꺼낼 때 기억이 남아요</Takeaway>
          </div>

          {/* 카드 3 */}
          <div className="hidden flex-col items-center gap-2 md:flex">
            <article className="flex w-full flex-col gap-4 rounded-2xl border border-line bg-white p-[25px] shadow-sm">
              <CardHead title="1·3·7일 간격 복습" source="Cepeda et al. (2006)" />
              <Chart label="1일, 3일, 7일, 30일 간격에 따른 기억 유지 곡선">
                <div className="absolute inset-x-[7.28%] bottom-[18.75%] top-1/4">
                  <div className="absolute inset-[-2.13%_0_-2.29%_-0.26%]">
                    <Asset name="research-c3-0" />
                  </div>
                </div>
                <div className="absolute inset-x-[7.28%] bottom-[62.5%] top-1/4">
                  <div className="absolute inset-[-10.36%_0_-10.41%_0]">
                    <Asset name="research-c3-1" />
                  </div>
                </div>
                <div className="absolute inset-[27.6%_65.68%_65.1%_31.14%]">
                  <Asset name="research-c3-2" />
                </div>
                <div className="absolute inset-[31.77%_36.59%_60.94%_60.23%]">
                  <Asset name="research-c3-2" />
                </div>
                <div className="absolute inset-[33.85%_5.68%_58.85%_91.13%]">
                  <Asset name="research-c3-3" />
                </div>
                <ChartText left={20.03} top={100.63} w={16.3}>1일</ChartText>
                <ChartText left={85.11} top={100.63} w={18.5}>3일</ChartText>
                <ChartText left={162.7} top={100.63} w={17.7}>7일</ChartText>
                <ChartText left={235.28} top={100.63} w={26} className="text-brand">30일</ChartText>
              </Chart>
            </article>
            <Takeaway>간격을 두고 다시 설명해야 해요</Takeaway>
          </div>
        </div>

        {/* 모바일 요약 */}
        <aside className="rounded-2xl border-2 border-brand bg-white p-4 md:hidden">
          <p className="text-[11px] font-medium leading-4 text-brand">근거 대조 + 간격 복습</p>
          <p className="text-[18px] font-semibold leading-7 text-ink">일반 AI 채팅과 달리 복습이 쌓여요</p>
        </aside>
      </Container>
    </section>
  );
}
