import Image from "next/image";
import { CTA_LABEL, ctaLinkProps } from "./cta";
import { Icon } from "./ui";

export function SpacedRecall() {
  return (
    <section id="spaced" className="overflow-hidden bg-brand px-4 pt-12 xl:px-0">
      <div className="mx-auto flex w-full max-w-[896px] flex-col items-center gap-4 px-2 md:px-6">
        {/* 모바일: 제목 위에 배치. PC는 아래 휴대폰 목업 왼쪽에 서 있는 캐릭터를 쓴다. */}
        <Image
          src="/landing/character-notebook.png"
          alt=""
          width={66}
          height={72}
          aria-hidden
          className="drop-shadow-md lg:hidden"
        />
        <p className="text-[11px] font-medium leading-4 text-brand-50">Spaced Recall</p>
        <h2 className="text-center text-[24px] font-semibold leading-8 tracking-[-0.25px] text-white md:text-[28px] md:leading-9">
          잊기 전에 다시 꺼내 보기
        </h2>
        <p className="max-w-[448px] text-center text-[14px] leading-5 text-brand-50">
          1일·3일·7일 간격으로 복습 목록에 올려 드려요(바꾸거나 건너뛸 수 있어요).<br className="hidden md:block" /> 이전 답을 가린 채 기억나는 만큼 직접 꺼내 보세요.
        </p>
        <div className="pt-1">
          <a
            {...ctaLinkProps()}
            className="flex items-center gap-1 rounded-full bg-white px-6 py-2 text-[14px] font-semibold leading-5 tracking-[0.1px] text-brand shadow-md hover:bg-brand-50"
          >
            <Icon name="spaced-cta" />
            {CTA_LABEL}
          </a>
        </div>

        {/* 휴대폰 목업 */}
        <div className="relative w-full max-w-[288px] pt-6">
          <Image
            src="/landing/character-notebook.png"
            alt=""
            width={137}
            height={150}
            aria-hidden
            className="absolute bottom-2 right-[calc(100%+24px)] hidden drop-shadow-lg lg:block"
          />
          <div className="rounded-t-2xl border-x-4 border-t-4 border-device-edge bg-device px-3 pt-3 shadow-xl">
            <div className="flex flex-col gap-2 rounded-t-xl bg-white p-4">
              <div className="flex items-center justify-between text-[11px] font-medium leading-4">
                <span className="text-brand">오늘의 복습</span>
                <span className="text-muted">3일 간격 복습</span>
              </div>
              <h3 className="text-base font-semibold leading-[22px] text-ink">데이터베이스 B-트리 인덱스</h3>
              <div className="flex items-center justify-between rounded-lg border border-line bg-surface p-[9px]">
                <span className="text-[12px] leading-[18px] tracking-[0.1px] text-muted">마지막 시도</span>
                <span className="text-[11px] font-medium leading-4 text-brand">3일 전 · 시도 2회</span>
              </div>
              <div className="rounded-lg bg-brand py-2 text-center text-[12px] font-semibold leading-4 tracking-[0.2px] text-white">
                가리고 다시 설명
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
