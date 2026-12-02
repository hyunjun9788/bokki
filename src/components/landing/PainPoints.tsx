import Image from "next/image";
import { Container, SectionTitle } from "./ui";

/* Figma 1:380 — 겹쳐 놓은 말풍선 카드 3장. 모바일 디자인에는 없어 md 이상에서만 노출한다. */

const BUBBLE =
  "relative flex flex-col px-10 py-7 backdrop-blur-md";

/** position 클래스(absolute/relative)가 함께 걸리면 충돌하므로 둘 중 하나만 넘긴다. */
function Face({ emoji, position = "relative" }: { emoji: string; position?: string }) {
  return (
    <span
      aria-hidden
      className={`flex size-14 shrink-0 items-center justify-center text-[44px] leading-none drop-shadow-md ${position}`}
    >
      {emoji}
    </span>
  );
}

export function PainPoints() {
  return (
    <section
      className="hidden border-b border-line px-4 pb-[49px] pt-12 md:block xl:px-0"
      style={{ backgroundImage: "linear-gradient(154.74deg, #a695f5 0%, #c7cbfc 50%, #dfebfb 100%)" }}
    >
      <Container className="flex flex-col items-center gap-8">
        <header className="flex max-w-[576px] flex-col items-center gap-2 text-center">
          <Image
            src="/landing/character-thinking.png"
            alt=""
            width={82}
            height={82}
            aria-hidden
            className="drop-shadow-md"
          />
          <span className="rounded-full bg-white/70 px-2 py-1 text-[11px] font-medium leading-4 text-brand">
            Pain Point
          </span>
          <SectionTitle>기존 공부법과 AI 채팅, 이런 점이 아쉽지 않으셨나요?</SectionTitle>
          <p className="text-[14px] leading-5 text-muted">
            자료를 읽고 정리하는 것만으로는 채워지지 않는 세 가지 복습의 빈틈을 정리했어요.
          </p>
        </header>

        <ul className="flex w-full max-w-[896px] flex-col gap-10 px-4 pt-6 lg:gap-0 lg:px-0 lg:pt-4">
          {/* 카드 1: 왼쪽 위 */}
          <li
            className={`${BUBBLE} rounded-[40px] rounded-br-none bg-white/85 shadow-[0_14px_34px_rgba(91,68,196,0.12)] lg:w-[484px] lg:rounded-[9999px] lg:rounded-br-none`}
          >
            <div className="flex flex-col gap-[3px] pr-4">
              <h3 className="text-base font-bold leading-[22px] text-brand"># 읽을 땐 다 이해한 것 같았어요</h3>
              <p className="text-[12px] leading-[19.5px] tracking-[0.1px] text-muted">
                강의나 노트를 보면서 정리할 때는 알 것 같지만, 자료를 덮고 직접 설명하려 하면 어디서 막히는지 몰랐어요.
              </p>
            </div>
            <Face emoji="😅" position="absolute -top-7 right-16" />
          </li>

          {/* 카드 2: 가운데 오른쪽 (카드 1과 겹침) */}
          <li className="lg:relative lg:h-[57px]">
            <div
              className={`${BUBBLE} rounded-[40px] rounded-bl-none bg-white/90 shadow-[0_14px_34px_rgba(91,68,196,0.14)] lg:absolute lg:-top-16 lg:left-[46%] lg:right-0 lg:rounded-[9999px] lg:rounded-bl-none`}
            >
              <div className="flex flex-col gap-[3px] pl-2">
                <h3 className="text-base font-bold leading-[22px] text-brand"># 대화만으로는 복습이 이어지기 어려워요</h3>
                <p className="text-[12px] leading-[19.5px] tracking-[0.1px] text-muted">
                  모르는 개념을 물어볼 순 있지만, 내가 빠뜨린 단계를 내 노트 원문과 대조하거나 <br className="hidden lg:block" />회차별로 비교하는 건 따로 챙겨야 해요.
                </p>
              </div>
              <Face emoji="🤖" position="absolute -top-7 right-16" />
            </div>
          </li>

          {/* 카드 3: 아래 가운데 */}
          <li className="lg:relative lg:h-[105px]">
            <div
              className={`${BUBBLE} flex-row items-center gap-6 rounded-[40px] rounded-br-none bg-white/95 shadow-[0_16px_38px_rgba(91,68,196,0.16)] lg:absolute lg:-top-4 lg:left-[16%] lg:right-[16%] lg:rounded-[9999px] lg:rounded-br-none`}
            >
              <Face emoji="⏰" />
              <div className="flex flex-col gap-[3px]">
                <h3 className="text-base font-bold leading-[22px] text-brand"># 자료가 없거나, 복습 주기를 놓치기 쉬워요</h3>
                <p className="text-[12px] leading-[19.5px] tracking-[0.1px] text-muted">
                  종이책으로 공부해 파일이 없어도 설명을 점검하고 싶고, 1일·3일·7일 뒤에 이전 답을 가린 채 <br className="hidden lg:block" />다시 꺼내 보고 싶어요.
                </p>
              </div>
            </div>
          </li>
        </ul>
      </Container>
    </section>
  );
}
