import type { Metadata } from "next";
import { TopicsList } from "@/features/topics/components/TopicsList";

export const metadata: Metadata = { title: "내 학습 주제" };

/** 내 학습 주제 목록. 저장된 학습은 브라우저에만 있어서(localStorage) 화면은 클라이언트에서 그린다. */
export default function TopicsPage() {
  return <TopicsList />;
}
