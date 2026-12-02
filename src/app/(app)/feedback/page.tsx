import type { Metadata } from "next";
import { FeedbackLoader } from "@/features/evaluation/components/FeedbackLoader";

export const metadata: Metadata = { title: "AI 확인" };

export default function FeedbackPage() {
  return <FeedbackLoader />;
}
