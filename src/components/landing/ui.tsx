import Image from "next/image";
import type { ReactNode } from "react";

/** public/landing 의 Figma 내보내기 SVG. 부모(relative) 박스를 가득 채운다. */
export function Asset({ name, className = "" }: { name: string; className?: string }) {
  return (
    <Image
      src={`/landing/${name}.svg`}
      alt=""
      fill
      unoptimized
      aria-hidden
      className={`object-fill ${className}`}
    />
  );
}

/** 고정 크기 아이콘 */
export function Icon({ name, size = 16 }: { name: string; size?: number }) {
  return (
    <Image
      src={`/landing/${name}.svg`}
      alt=""
      width={size}
      height={size}
      unoptimized
      aria-hidden
      className="shrink-0"
    />
  );
}

export function Eyebrow({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <p className={`text-[11px] font-medium leading-4 text-brand ${className}`}>{children}</p>
  );
}

export function SectionTitle({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <h2
      className={`text-[24px] font-semibold leading-[32px] tracking-[-0.25px] text-ink md:text-[28px] md:leading-[36px] ${className}`}
    >
      {children}
    </h2>
  );
}

/** 섹션 공통 컨테이너: 디자인 기준 1024px 콘텐츠 폭 */
export function Container({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto w-full max-w-[1024px] ${className}`}>{children}</div>;
}
