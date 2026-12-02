import type { Metadata } from "next";
import { StudyHome } from "@/features/home/components/StudyHome";

export const metadata: Metadata = { title: "복습 홈" };

/** 복습 홈. 저장된 학습은 브라우저에만 있어서(localStorage) 화면은 클라이언트에서 그린다. */
export default function AppHome() {
  return <StudyHome />;
}
