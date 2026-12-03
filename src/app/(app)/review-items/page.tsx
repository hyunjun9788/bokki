import type { Metadata } from "next";
import { ReviewItems } from "@/features/review-items/components/ReviewItems";

export const metadata: Metadata = { title: "한 번 더 살펴볼 개념" };

export default function ReviewItemsPage() {
  return <ReviewItems />;
}
