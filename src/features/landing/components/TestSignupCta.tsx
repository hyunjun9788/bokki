import Image from "next/image";
import { CTA_LABEL, ctaLinkProps } from "./cta";

export function TestSignupCta() {
  return (
    <section id="start" className="bg-surface px-4 py-12">
      <div className="mx-auto flex w-full max-w-[576px] flex-col items-center gap-4">
        <Image
          src="/landing/cta-character.png"
          alt=""
          width={94}
          height={86}
          aria-hidden
          className="drop-shadow-md"
        />
        <h2 className="text-center text-[24px] font-semibold leading-8 tracking-[-0.25px] text-ink md:text-[28px] md:leading-9">
          오늘 공부한 내용,
          <br className="md:hidden" /> 백지에 한 번 꺼내 보세요.
        </h2>
        <p className="text-center text-[14px] leading-5 text-muted">
          별도 회원가입 없이 소셜 계정으로 바로 시작할 수 있어요.
        </p>
        <div className="pt-1">
          <a
            {...ctaLinkProps()}
            className="inline-flex rounded-full bg-brand px-6 py-2.5 text-[14px] font-semibold leading-5 tracking-[0.1px] text-white shadow-md hover:bg-brand-900"
          >
            {CTA_LABEL}
          </a>
        </div>
      </div>
    </section>
  );
}
