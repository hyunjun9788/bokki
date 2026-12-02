"use client";

import Image from "next/image";
import { useState } from "react";

type Status = { kind: "idle" } | { kind: "error"; message: string } | { kind: "pending" };

/**
 * 사전 신청 폼 — UI만 구현.
 * TODO: 저장 방식(DB 테이블 / 외부 폼 서비스)과 개인정보 수집·이용 동의 문구가 정해지면 연결한다.
 * 지금은 성공한 것처럼 보이지 않도록 "준비 중" 상태만 안내한다.
 */
function PreRegisterForm() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setStatus({ kind: "error", message: "이메일 주소를 확인해 주세요." });
      return;
    }
    setStatus({ kind: "pending" });
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex w-full flex-col gap-2 pt-1">
      <div className="flex flex-col gap-2 sm:flex-row">
        <label htmlFor="pre-email" className="sr-only">
          이메일 주소
        </label>
        <input
          id="pre-email"
          type="email"
          autoComplete="email"
          inputMode="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="이메일 주소를 입력하세요"
          aria-invalid={status.kind === "error"}
          aria-describedby="pre-status"
          className="min-w-0 flex-1 rounded-full border border-line bg-white px-[17px] py-3 text-[14px] text-ink placeholder:text-placeholder focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/30"
        />
        <button
          type="submit"
          className="rounded-full bg-brand px-6 py-2.5 text-[14px] font-semibold leading-5 tracking-[0.1px] text-white hover:bg-brand-900"
        >
          사전 신청하기
        </button>
      </div>
      <p id="pre-status" role="status" className="min-h-5 text-center text-[12px] leading-5 text-muted">
        {status.kind === "error" && <span className="text-bad-fg">{status.message}</span>}
        {status.kind === "pending" && "사전 신청 접수는 아직 준비 중이에요. 곧 열릴 예정입니다."}
      </p>
    </form>
  );
}

export function PreRegisterCta() {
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
        <p className="text-center text-[14px] leading-5 text-muted">베타 사전 신청자에게 가장 먼저 열어 드려요.</p>
        <PreRegisterForm />
      </div>
    </section>
  );
}
