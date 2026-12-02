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
  folder: "M3.5 6.5A1.5 1.5 0 0 1 5 5h4l2 2.5h8A1.5 1.5 0 0 1 20.5 9v8.5A1.5 1.5 0 0 1 19 19H5a1.5 1.5 0 0 1-1.5-1.5v-11Z",
  fact: "M6 4.5h12v15H6zM9 9.5h6M9 13h6M9 16h3",
  lock: "M6.5 10.5h11v9h-11zM8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5",
  search: "M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13ZM15.5 15.5 20 20",
  eyeOff: "M3 12s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6ZM12 14.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM4 4l16 16",
  upload: "M12 15V4.5M8 8l4-4 4 4M5 14.5V19h14v-4.5",
  edit: "M4.5 19.5l1-4L16 5a2 2 0 0 1 3 3L8.5 18.5l-4 1ZM14.5 6.5l3 3",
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
