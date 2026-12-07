import { Container, Eyebrow, Icon, SectionTitle } from "./ui";

const STEPS = [
  ["01 주제 설정", "주제와 내 자료(선택) 입력"],
  ["02 질문 선택", "제안 질문 선택 또는 직접 작성"],
  ["03 복기", "자료 가리고 글·그림으로 답하기"],
  ["04 AI 피드백", "그림 해석 확인·근거 유형 표시"],
  ["05 다시 복습", "항목 검토 후 가리고 다시 설명"],
] as const;

function EvidenceCard() {
  return (
    <div className="flex flex-col gap-4 self-center rounded-2xl border border-line bg-white p-[25px] shadow-sm">
      <div className="flex items-center justify-between border-b border-line pb-[9px]">
        <h3 className="text-base font-semibold leading-[22px] text-ink">원문 근거 대조</h3>
        <span className="text-[11px] font-medium leading-4 text-brand">근거: 내 자료</span>
      </div>
      <div className="flex flex-col gap-1 rounded-xl border border-line bg-surface p-[17px]">
        <p className="text-[11px] font-medium leading-4 text-muted">내 설명</p>
        <p className="text-[14px] leading-5 text-ink">
          엽록소가 빛을 흡수하면 물이 분해되어 산소가 나오고, ATP와 NADPH로 포도당을 만들어요.
        </p>
      </div>
      <div className="flex flex-col gap-1 rounded-xl bg-brand-50 p-4 text-brand-900">
        <p className="text-[11px] font-medium leading-4">자료 원문</p>
        <p className="text-[12px] leading-[18px] tracking-[0.1px]">
          &ldquo;스트로마에서 진행되는 캘빈 회로는 ATP와 NADPH를 소모해 이산화탄소(CO₂)를 고정하여 포도당을 합성한다.&rdquo;
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-1">
        <span className="rounded-full bg-ok-bg px-2 py-1 text-[11px] font-medium leading-4 text-ok-fg">잘 설명 3</span>
        <span className="rounded-full bg-warn-bg px-2 py-1 text-[11px] font-medium leading-4 text-warn-fg">
          보완 1 · CO₂ 고정
        </span>
      </div>
    </div>
  );
}

export function SourceVerification() {
  return (
    <section
      id="source"
      className="flex flex-col gap-8 border-b border-line bg-surface px-4 pb-[49px] pt-8 md:pt-12 xl:px-0"
    >
      {/* 모바일 디자인에는 이 분할 영역이 없어 md 이상에서만 노출 */}
      <Container className="hidden gap-8 md:grid lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.15fr)]">
        <div className="flex flex-col gap-4 self-center">
          <Eyebrow>Source Verification</Eyebrow>
          <SectionTitle>
            자료가 있으면 자료로,
            <br />
            없으면 주제만으로
          </SectionTitle>
          <p className="text-[14px] leading-5 text-muted">
            강의 노트나 교재의 글을 붙여 넣으면 원문 발췌와 나란히 대조하고, 종이책으로 공부해 자료가 없을 때는 주제만으로
            AI 일반 지식에 기반해 피드백해요. 확신하기 어려운 내용은 단정하지 않고 확인이 필요한 부분으로 남겨요.
          </p>
          <ul className="flex flex-col gap-2 pt-1">
            <li className="flex items-center gap-2">
              <span className="flex size-8 items-center justify-center rounded-full bg-brand-50">
                <Icon name="source-check" />
              </span>
              <span className="text-[14px] font-semibold leading-5 tracking-[0.1px] text-ink">
                근거: 내 자료 — 지적마다 원문 발췌 표시
              </span>
            </li>
            <li className="flex items-center gap-2">
              <span className="flex size-8 items-center justify-center rounded-full bg-chip-2">
                <Icon name="source-ai" />
              </span>
              <span className="text-[14px] font-semibold leading-5 tracking-[0.1px] text-ink">
                근거: AI 일반 지식 — 교재 기준 평가 아님, 불확실한 내용은 확인 필요로 표시
              </span>
            </li>
          </ul>
        </div>
        <EvidenceCard />
      </Container>

      <Container className="flex flex-col gap-4 md:border-t md:border-line md:pt-[33px]">
        <ol className="grid grid-cols-2 gap-2 md:grid-cols-5">
          {STEPS.map(([step, desc]) => (
            <li key={step} className="flex flex-col gap-1 rounded-xl border border-line bg-white p-[9px]">
              <span className="text-[11px] font-medium leading-4 text-brand">{step}</span>
              <span className="text-[12px] leading-[18px] tracking-[0.1px] text-ink">{desc}</span>
            </li>
          ))}
        </ol>
        <aside className="flex items-start gap-2 rounded-2xl border border-line bg-white px-[25px] py-[17px]">
          <span className="mt-0.5">
            <Icon name="notice" />
          </span>
          <p className="text-[12px] leading-[18px] tracking-[0.1px] text-muted">
            <strong className="font-bold text-ink">AI 한계 안내:</strong> 글씨나 화살표가 불명확하면 판단을 보류하며, AI가
            읽은 그림 해석을 먼저 확인해 다르게 읽은 부분을 고쳐 다시 확인할 수 있어요. AI 평가는 공식 시험 채점이 아니며, 중요한 시험 답안의 최종
            판단은 반드시 교재로 직접 확인해 주세요.
          </p>
        </aside>
      </Container>
    </section>
  );
}
