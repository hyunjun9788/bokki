import Link from "next/link";
import { ctaLinkProps } from "./cta";
import { Icon } from "./ui";

const NAV = [
  { href: "#report", label: "복습 보고서" },
  { href: "#source", label: "근거 대조" },
  { href: "#spaced", label: "간격 복습" },
  { href: "#principle", label: "학습 원리" },
];

export function Header() {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-[44px] w-full max-w-[1024px] items-center justify-between px-4 xl:px-0">
        <Link href="/" className="flex items-center gap-2">
          <span className="flex size-7 items-center justify-center rounded-md bg-brand">
            <Icon name="header-logo" />
          </span>
          <span className="text-base font-semibold leading-[22px] text-ink">보끼와 복기</span>
        </Link>

        <nav aria-label="주요 메뉴" className="hidden items-center gap-6 md:flex">
          {NAV.map((n) => (
            <a key={n.href} href={n.href} className="py-0.5 text-[14px] leading-5 text-muted hover:text-ink">
              {n.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <a
            href="#hero-demo"
            className="hidden px-2 py-1 text-[12px] font-semibold leading-4 tracking-[0.2px] text-muted hover:text-ink md:block"
          >
            예시 보기
          </a>
          <a
            {...ctaLinkProps()}
            className="rounded-full bg-brand px-4 py-1 text-[12px] font-semibold leading-4 tracking-[0.2px] text-white hover:bg-brand-900"
          >
            테스트 신청
          </a>
        </div>
      </div>
    </header>
  );
}
