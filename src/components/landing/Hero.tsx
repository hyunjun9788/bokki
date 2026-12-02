import Image from "next/image";
import { CTA_LABEL, ctaLinkProps } from "./cta";
import { PeekVideo } from "./PeekVideo";
import { Asset, Icon } from "./ui";

/* Figma 1:60 — 금리 인상의 파급 경로 다이어그램 (기준 폭 420px). 벡터는 내보낸 SVG 그대로 사용. */
const VECTORS: { name: string; inset: string; inner: string }[] = [
  { name: "hero-d0", inset: "inset-[11.43%_71.9%_65.71%_1.9%]", inner: "inset-[-2.03%_-0.59%]" },
  { name: "hero-d1", inset: "inset-[22.86%_64.76%_77.14%_28.1%]", inner: "inset-[-0.68px_0]" },
  { name: "hero-d2", inset: "inset-[11.43%_37.62%_65.71%_36.19%]", inner: "inset-[-2.03%_-0.59%]" },
  { name: "hero-d3", inset: "inset-[22.86%_30.48%_77.14%_62.38%]", inner: "inset-[-0.68px_0]" },
  { name: "hero-d4", inset: "inset-[11.43%_2.38%_65.71%_70.48%]", inner: "inset-[-2.03%_-0.57%]" },
  { name: "hero-d5", inset: "inset-[34.29%_64.76%_25.71%_15%]", inner: "inset-[-0.97%_-0.42%]" },
  { name: "hero-d6", inset: "inset-[62.86%_37.62%_14.29%_36.19%]", inner: "inset-[-2.19%_-0.63%_-2.19%_-0.64%]" },
  { name: "hero-d3", inset: "inset-[74.29%_30.48%_25.71%_62.38%]", inner: "inset-[-0.68px_0]" },
  { name: "hero-d7", inset: "inset-[34.29%_15.95%_40%_84.05%]", inner: "inset-[0_-0.68px]" },
  { name: "hero-d8", inset: "inset-[62.86%_2.38%_14.29%_70.48%]", inner: "inset-[-2.19%_-0.61%]" },
];

const LABELS: { text: string; left: number; top: number; w: number; bad?: boolean }[] = [
  { text: "기준금리 인상", left: 34.48, top: 26.5, w: 62.3 },
  { text: "대출 금리 상승", left: 183.03, top: 26.5, w: 65.2 },
  { text: "소비·투자 감소", left: 335.09, top: 26.5, w: 65.2 },
  { text: "환율 경로 (누락)", left: 179.13, top: 101.5, w: 73, bad: true },
  { text: "물가 상승 둔화", left: 335.11, top: 101.5, w: 65.2 },
];

function PathDiagram() {
  return (
    <div
      role="img"
      aria-label="기준금리 인상에서 대출 금리 상승, 소비·투자 감소로 이어지는 경로. 환율 경로가 누락되어 있음."
      className="relative h-[145.83px] w-[420px] max-w-full overflow-hidden"
    >
      {VECTORS.map((v, i) => (
        <div key={i} className={`absolute ${v.inset}`}>
          <div className={`absolute ${v.inner}`}>
            <Asset name={v.name} />
          </div>
        </div>
      ))}
      {LABELS.map((l) => (
        <p
          key={l.text}
          className={`absolute whitespace-nowrap text-[11.458px] leading-[14px] ${l.bad ? "text-bad-fg" : "text-ink"}`}
          style={{ left: l.left, top: l.top, width: l.w }}
        >
          {l.text}
        </p>
      ))}
    </div>
  );
}

/** 모바일·태블릿용 단순 다이어그램 (Figma 모바일 1:462) */
function SimpleDiagram() {
  const box = "rounded-lg border bg-white px-2 py-1.5 text-center text-[11px] leading-4 text-ink";
  return (
    <div className="flex flex-col gap-3 py-2" role="img" aria-label="금리 인상 파급 경로 다이어그램">
      <div className="flex items-center">
        <span className={`${box} border-line`}>기준금리 인상</span>
        <span className="h-px flex-1 bg-ink" />
        <span className={`${box} border-line`}>대출 금리 상승</span>
        <span className="h-px flex-1 bg-ink" />
        <span className={`${box} border-line`}>소비·투자 감소</span>
      </div>
      <div className="flex justify-end gap-3">
        <span className={`${box} border-dashed border-bad-fg bg-bad-bg text-bad-fg`}>환율 경로 (누락)</span>
        <span className={`${box} border-brand bg-surface-2`}>물가 상승 둔화</span>
      </div>
    </div>
  );
}

function FeedbackPanel() {
  return (
    <div className="hidden flex-col gap-1 bg-surface-2 px-6 pb-20 pt-6 lg:flex">
      <p className="text-[12px] font-semibold leading-4 tracking-[0.2px]">AI 피드백 요약</p>
      <div className="flex items-center justify-between rounded-lg bg-ok-bg px-2 py-1 text-ok-fg">
        <span className="text-[12px] leading-[18px] tracking-[0.1px]">기준금리 → 소비·투자 경로</span>
        <span className="text-[11px] font-medium leading-4">잘 설명</span>
      </div>
      <div className="flex flex-col gap-1 rounded-lg bg-bad-bg px-2 py-1 text-bad-fg">
        <span className="text-[11px] font-medium leading-4">보완 · 노트 3쪽</span>
        <span className="text-[12px] leading-[18px] tracking-[0.1px]">
          원화 가치 상승으로 수입 물가가 내려가는 경로가 빠졌어요.
        </span>
      </div>
    </div>
  );
}

export function Hero() {
  return (
    <section id="hero-demo" className="relative flex flex-col items-center gap-8 bg-white pt-8 md:pt-12">
      {/* 화면 왼쪽 끝에서 고개를 내미는 캐릭터 영상. lg 이상에서만 노출. */}
      <PeekVideo />
      <div className="flex w-full max-w-[896px] flex-col items-center gap-4 px-6">
        <span className="rounded-full bg-brand-50 px-2 py-1 text-[11px] font-medium leading-4 text-brand">
          쓰고, 그리고, 다시 기억하기
        </span>
        <h1 className="text-center text-[28px] font-bold leading-9 tracking-[-0.5px] text-ink md:text-[36px] md:leading-[44px]">
          읽을 땐 알았는데,
          <br />
          설명하려니 막히셨죠?
        </h1>
        <p className="max-w-[620px] text-center text-[14px] leading-6 text-muted md:text-base">
          공부한 내용을 자료 없이 백지에 글이나 그림으로 꺼내 보세요.
          <br className="hidden md:block" /> AI가 빠진 단계와 확인이 필요한 연결을 근거와 함께 짚어 드려요.
        </p>
        <div className="pt-1">
          <a
            {...ctaLinkProps()}
            className="flex items-center gap-2 rounded-full bg-brand px-6 py-2 text-[14px] font-semibold leading-5 tracking-[0.1px] text-white shadow-md hover:bg-brand-900"
          >
            <Icon name="hero-cta" />
            {CTA_LABEL}
          </a>
        </div>
      </div>

      {/* 태블릿 목업 + 하단 보라 밴드 */}
      <div className="relative mt-16 w-full px-4 pt-2 md:px-12 lg:mt-0 xl:px-[216px]">
        <div className="absolute inset-x-0 bottom-0 h-24 bg-brand md:h-32" aria-hidden />
        {/* lg 미만: 목업 뒤에 숨어 있다가 윗면 위로 올라오는 캐릭터(lg 이상은 왼쪽 빼꼼 영상을 쓴다).
            목업(z-10)이 위에 있어 숨은 동안 가려지고, 글로벌 CSS의 .animate-rise 가 위로 밀어 올린다.
            목업과 같은 좌우 여백을 가진 래퍼 안에서 가운데 정렬하므로 목업 중앙에 위치한다. 누끼(투명 PNG)라 블렌드 불필요. */}
        <div className="pointer-events-none absolute inset-x-0 top-2 z-0 flex justify-center lg:hidden" aria-hidden>
          <Image
            src="/landing/character-rise.png"
            alt=""
            width={440}
            height={376}
            className="animate-rise h-auto w-[112px]"
          />
        </div>
        <div className="relative z-10 mx-auto w-full max-w-[848px] rounded-t-2xl border-x-4 border-t-4 border-device-edge bg-device px-3 pt-3 shadow-xl">
          <div className="overflow-hidden rounded-t-xl border border-line bg-white">
            <div className="flex items-center justify-between border-b border-line bg-surface px-4 py-2">
              <div className="flex items-center gap-2">
                <span className="size-2.5 rounded-full bg-line" />
                <span className="text-[12px] font-semibold leading-4 tracking-[0.2px]">
                  <span className="hidden lg:inline">경제학 입문 · </span>금리 인상의 파급 경로
                </span>
              </div>
              <span className="hidden text-[11px] font-medium leading-4 text-brand lg:block">근거: 내 강의 노트</span>
              <span className="text-[11px] font-medium leading-4 text-brand lg:hidden">잘 설명 4 · 보완 1</span>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
              <div className="flex flex-col gap-2 border-line p-4 lg:border-r lg:p-6">
                <div className="hidden items-center justify-between text-[11px] font-medium leading-4 text-muted lg:flex">
                  <span>내 백지 다이어그램</span>
                  <span>잘 설명 4 · 보완 1</span>
                </div>
                <div className="hidden lg:block">
                  <PathDiagram />
                </div>
                <div className="lg:hidden">
                  <SimpleDiagram />
                </div>
              </div>
              <FeedbackPanel />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
