"use client";

import Image from "next/image";
import { useState } from "react";

const PROVIDERS = [
  { id: "kakao", label: "카카오로 계속하기", style: "border-[#fee500] bg-[#fee500] hover:brightness-95" },
  { id: "google", label: "Google로 계속하기", style: "border-line bg-white hover:bg-surface" },
];

export function SocialLogin() {
  const [pending, setPending] = useState(false);

  return (
    <div className="flex flex-col gap-2">
      {PROVIDERS.map((p) => (
        <button
          key={p.id}
          type="button"
          // TODO: Spring 백엔드의 OAuth2 로그인이 준비되면 해당 주소로 이동시킨다.
          onClick={() => setPending(true)}
          className={`flex w-full cursor-pointer items-center justify-center gap-2 rounded-full border px-4 py-2 text-[14px] font-semibold leading-5 tracking-[0.1px] text-ink ${p.style}`}
        >
          <Image src={`/login/${p.id}-16.svg`} alt="" width={16} height={16} unoptimized />
          {p.label}
        </button>
      ))}
      <p role="status" className="text-center text-[12px] leading-[18px] text-brand empty:hidden">
        {pending ? "로그인 기능은 아직 준비 중이에요." : ""}
      </p>
    </div>
  );
}
