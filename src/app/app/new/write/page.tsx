import type { Metadata } from "next";
import { WriteLoader } from "@/components/app/WriteLoader";

export const metadata: Metadata = { title: "설명하기" };

export default function WritePage() {
  return <WriteLoader />;
}
