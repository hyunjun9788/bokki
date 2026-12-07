import type { Metadata } from "next";
import Image from "next/image";
import { Suspense } from "react";
import { SocialLogin } from "@/features/auth/components/SocialLogin";
import { Header } from "@/features/landing/components/Header";

export const metadata: Metadata = {
  title: "로그인 — 보끼와 복기",
  robots: { index: false },
};

/* Figma 37:101 — 로그인 (PC 37:2 / 모바일 37:52). 헤더는 랜딩의 것을 그대로 쓴다. */
export default function LoginPage() {
  return (
    <>
      <Header />
      <main className="flex flex-1 flex-col items-center justify-center bg-surface px-4 py-12 md:px-6">
        <div className="flex w-full max-w-[448px] flex-col gap-4">
          <section
            aria-labelledby="login-title"
            className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-6 md:gap-6 md:p-8"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 flex-col gap-1">
                <p className="text-[11px] font-medium leading-4 text-brand">
                  보끼와 복기<span className="hidden md:inline"> · ACTIVE RECALL</span>
                </p>
                <h1 id="login-title" className="text-[22px] font-semibold leading-7 tracking-[-0.15px] text-ink">
                  다시 꺼내 볼 준비 되셨나요?
                </h1>
                <p className="break-keep text-[12px] leading-[18px] text-muted md:text-[14px] md:leading-5">
                  작성한 백지 복기와 1·3·7일 복습 일정을 이어서 볼 수 있어요.
                </p>
              </div>
              <Image
                src="/landing/character-notebook.png"
                alt=""
                width={381}
                height={410}
                priority
                className="h-auto w-16 shrink-0 md:w-24"
              />
            </div>
            <Suspense>
              <SocialLogin />
            </Suspense>
            <p className="break-keep text-center text-[12px] leading-[18px] tracking-[0.1px] text-muted">
              별도 회원가입 없이 소셜 계정으로 바로 시작할 수 있어요.
            </p>
          </section>
        </div>
      </main>
      <footer className="bg-surface px-4 py-3 text-center text-[11px] font-medium leading-4 text-muted md:py-5">
        보끼와 복기 · 이용약관 · 개인정보처리방침
      </footer>
    </>
  );
}
