import type { ReactNode } from "react";

/** 서비스 화면용 24px 선 아이콘. 장식용이므로 스크린리더에서 숨긴다. */
const PATHS = {
  home: "M3 11.5 12 4l9 7.5M5.5 10v9.5h13V10",
  book: "M5 4.5h10.5A3.5 3.5 0 0 1 19 8v11.5H8.5A3.5 3.5 0 0 1 5 16V4.5ZM5 16a3.5 3.5 0 0 1 3.5-3.5H19",
  calendar: "M4.5 6.5h15v13h-15zM4.5 10.5h15M8.5 4v4M15.5 4v4M9 15l2 2 4-4",
  warning: "M12 4 3 19.5h18L12 4ZM12 10v4.5M12 17v.01",
  plus: "M12 5v14M5 12h14",
  play: "M8 5.5v13l10-6.5-10-6.5Z",
  chevron: "m9.5 6 6 6-6 6",
} as const;

export type IconName = keyof typeof PATHS;

export function AppIcon({ name, size = 18 }: { name: IconName; size?: number }) {
  const d: ReactNode = <path d={PATHS[name]} />;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className="shrink-0"
    >
      {d}
    </svg>
  );
}
