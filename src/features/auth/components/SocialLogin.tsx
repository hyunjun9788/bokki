"use client";

import Image from "next/image";
import { useSearchParams } from "next/navigation";

const PROVIDERS = [
  { id: "kakao", label: "카카오로 계속하기", style: "border-[#fee500] bg-[#fee500] hover:brightness-95" },
  { id: "google", label: "Google로 계속하기", style: "border-line bg-white hover:bg-surface" },
];

/**
 * 소셜 로그인 버튼. 누르면 Spring 백엔드의 OAuth 로그인으로 넘어간다(/api/v1/** 는 Next 가 백엔드로 전달).
 * 로그인에 실패하면 백엔드가 /login?error=1 로 돌려보낸다.
 */
export function SocialLogin() {
  const failed = useSearchParams().get("error") !== null;

  return (
    <div className="flex flex-col gap-2">
      {PROVIDERS.map((p) => (
        // 페이지 이동 + 외부 리다이렉트가 필요해서 <Link> 대신 일반 링크를 쓴다.
        <a
          key={p.id}
          href={`/api/v1/auth/login/${p.id}`}
          className={`flex w-full cursor-pointer items-center justify-center gap-2 rounded-full border px-4 py-2 text-[14px] font-semibold leading-5 tracking-[0.1px] text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${p.style}`}
        >
          <Image src={`/login/${p.id}-16.svg`} alt="" width={16} height={16} unoptimized />
          {p.label}
        </a>
      ))}
      {failed && (
        <p role="alert" className="text-center text-[12px] leading-[18px] text-bad-fg">
          로그인하지 못했어요. 잠시 뒤 다시 시도해 주세요.
        </p>
      )}
    </div>
  );
}
