import type { Metadata } from "next";
import { WriteLoader } from "@/features/attempts/components/WriteLoader";

export const metadata: Metadata = { title: "설명하기" };

export default function WritePage() {
  return <WriteLoader />;
}
