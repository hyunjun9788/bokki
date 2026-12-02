import type { ReactNode } from "react";

/** 서비스 화면용 24px 선 아이콘. 장식용이므로 스크린리더에서 숨긴다. */
const PATHS = {
  home: "M3 11.5 12 4l9 7.5M5.5 10v9.5h13V10",
  book: "M5 4.5h10.5A3.5 3.5 0 0 1 19 8v11.5H8.5A3.5 3.5 0 0 1 5 16V4.5ZM5 16a3.5 3.5 0 0 1 3.5-3.5H19",
  calendar: "M4.5 6.5h15v13h-15zM4.5 10.5h15M8.5 4v4M15.5 4v4M9 15l2 2 4-4",
  warning: "M12 4 3 19.5h18L12 4ZM12 10v4.5M12 17v.01",
  plus: "M12 5v14M5 12h14",
  filter: "M4 5.5h16l-6 7v6l-4-2v-4l-6-7Z",
  star: "M12 4.5l2.3 4.8 5.2.7-3.8 3.7.9 5.2L12 16.4l-4.6 2.5.9-5.2L4.5 10l5.2-.7L12 4.5Z",
  inbox: "M4.5 13.5l2-7h11l2 7v5h-15v-5ZM4.5 13.5h4.5l1 2h4l1-2h4.5",
  grid: "M4.5 4.5h6v6h-6zM13.5 4.5h6v6h-6zM4.5 13.5h6v6h-6zM13.5 13.5h6v6h-6z",
  hash: "M9.5 4.5 8 19.5M16 4.5l-1.5 15M5 9h14.5M4.5 15H19",
  doc: "M7 4.5h7.5L18 8v11.5H7v-15ZM14.5 4.5V8H18M9.5 12h5M9.5 15h5",
  dots: "M6 12h.01M12 12h.01M18 12h.01",
  folderPlus: "M3.5 6.5A1.5 1.5 0 0 1 5 5h4l2 2.5h8A1.5 1.5 0 0 1 20.5 9v8.5A1.5 1.5 0 0 1 19 19H5a1.5 1.5 0 0 1-1.5-1.5v-11ZM12 11v5M9.5 13.5h5",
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

export function AppIcon({ name, size = 18, filled = false }: { name: IconName; size?: number; filled?: boolean }) {
  const d: ReactNode = <path d={PATHS[name]} />;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? "currentColor" : "none"}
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
