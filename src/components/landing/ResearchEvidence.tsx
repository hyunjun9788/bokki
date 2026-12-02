import { Asset, Container, Eyebrow, SectionTitle } from "./ui";

/*
 * 기획서 14장: 연구 수치는 대상·비교 조건·측정 시점·한계를 확인할 때만 쓰고,
 * 연구 결과를 서비스 자체의 효과로 표시하지 않는다.
 *
 * - 이전 시안의 퍼센트 막대/곡선(82%/34%, 68%/42% 등)은 원 논문 값으로 확인되지 않아 모두 제거했다.
 * - 카드에는 연구가 말한 내용만 문장으로 쓰고, 보끼가 정한 설정(1·3·7일)은 점선 박스로 분리한다.
 * - TODO(확인 필요): 카드 2의 "약 50% 더 높다"는 논문 본문이 아니라 보도자료 표현이다.
 *   본문 수치(값, 쪽수/표 번호)를 확인하면 교체하고, 확인 전에는 이 문구를 빼는 것을 고려한다.
 */

function CardHead({ title, source }: { title: string; source: string }) {
  return (
    <div className="flex flex-col gap-1">
      <h3 className="text-base font-semibold leading-[22px] text-ink">{title}</h3>
      <p className="text-[11px] font-medium leading-4 text-muted">출처: {source}</p>
    </div>
  );
}

function Finding({ children }: { children: React.ReactNode }) {
  return <p className="text-[12px] leading-[19.5px] tracking-[0.1px] text-ink">{children}</p>;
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
            <article className="flex w-full flex-1 flex-col gap-4 rounded-2xl border border-line bg-white p-[25px] shadow-sm">
              <CardHead title="설명 깊이의 착각" source="Rozenblit & Keil (2002)" />
              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-2">
                  <div className="flex-1 rounded-xl bg-surface p-3">
                    <p className="text-[11px] font-medium leading-4 text-muted">설명 전</p>
                    <p className="text-[12px] leading-[18px] tracking-[0.1px] text-ink">“이 정도면 잘 알아”</p>
                  </div>
                  <span aria-hidden className="text-[18px] leading-none text-brand">
                    ↘
                  </span>
                  <div className="flex-1 rounded-xl bg-brand-50 p-3">
                    <p className="text-[11px] font-medium leading-4 text-brand-900">설명 후</p>
                    <p className="text-[12px] leading-[18px] tracking-[0.1px] text-ink">“생각보다 설명이 안 되네”</p>
                  </div>
                </div>
                <p className="text-[11px] leading-4 text-muted">이해했다는 느낌의 변화를 나타낸 도식이며, 수치가 아니에요.</p>
              </div>
              <Finding>참가자들은 원리를 직접 설명해 본 뒤에야, 자신이 아는 정도를 낮게 다시 평가했어요.</Finding>
            </article>
            <Takeaway>직접 설명해야 빈틈이 보여요</Takeaway>
          </div>

          {/* 카드 2 — 모바일에도 노출 */}
          <div className="flex flex-col items-center gap-2">
            <article className="flex w-full flex-1 flex-col gap-4 rounded-2xl border border-line bg-white p-[25px] shadow-sm">
              <CardHead title="자료 없는 인출 연습" source="Karpicke & Blunt (2011) · 대학생 대상" />
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2 rounded-xl bg-surface px-3 py-2 text-[12px] leading-[18px] tracking-[0.1px]">
                  <span className="text-muted">자료 보며 개념도 만들기</span>
                </div>
                <div className="flex items-center justify-between gap-2 rounded-xl border border-brand bg-brand-50 px-3 py-2 text-[12px] leading-[18px] tracking-[0.1px]">
                  <span className="text-ink">자료 덮고 글로 쓰기</span>
                  <span className="shrink-0 text-[11px] font-medium text-brand">일주일 뒤 더 높음</span>
                </div>
              </div>
              <Finding>
                일주일 뒤 시험에서 글로 쓴 집단이 더 높았어요. 보도자료는 약 50% 더 높다고 소개했어요.
              </Finding>
            </article>
            <Takeaway>안 보고 꺼내는 연습이 도움이 돼요</Takeaway>
          </div>

          {/* 카드 3 */}
          <div className="hidden flex-col items-center gap-2 md:flex">
            <article className="flex w-full flex-1 flex-col gap-4 rounded-2xl border border-line bg-white p-[25px] shadow-sm">
              <CardHead title="간격을 둔 복습" source="Cepeda et al. (2006)" />
              <Finding>기억해야 할 기간이 길수록, 복습 간격도 그에 맞춰 길게 잡는 게 좋았어요.</Finding>
              {/* 연구 내용이 아니라 보끼가 정한 설정 — 점선 박스로 구분 */}
              <div className="mt-auto flex flex-col gap-1 rounded-xl border border-dashed border-brand bg-surface p-3">
                <p className="text-[11px] font-medium leading-4 text-brand">보끼의 기본 일정</p>
                <p className="text-[12px] leading-[18px] tracking-[0.1px] text-ink">
                  1일 · 3일 · 7일 뒤에 복습해요. 처음 쓰는 가설이고, 직접 바꿀 수 있어요.
                </p>
              </div>
            </article>
            <Takeaway>간격을 두고 다시 꺼내 보세요</Takeaway>
          </div>
        </div>

        <p className="text-center text-[12px] leading-[18px] tracking-[0.1px] text-muted">
          연구가 서비스의 효과를 보장하는 건 아니에요.
        </p>

        {/* 모바일 요약 */}
        <aside className="rounded-2xl border-2 border-brand bg-white p-4 md:hidden">
          <p className="text-[11px] font-medium leading-4 text-brand">근거 대조 + 간격 복습</p>
          <p className="text-[18px] font-semibold leading-7 text-ink">일반 AI 채팅과 달리 복습이 쌓여요</p>
        </aside>
      </Container>
    </section>
  );
}
