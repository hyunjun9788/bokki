import type { Metadata } from "next";
import { ReviewItems } from "@/features/review-items/components/ReviewItems";

export const metadata: Metadata = { title: "검토 대기" };

export default function ReviewItemsPage() {
  return <ReviewItems />;
}
