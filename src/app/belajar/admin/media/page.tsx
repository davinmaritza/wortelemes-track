import type { Metadata } from "next";
import LearningAdmin from "@/components/learning/LearningAdmin";

export const metadata: Metadata = { title: "Media — Kelola ruang belajar" };
export default function LearningAdminMediaPage() {
  return <LearningAdmin initialTab="media" />;
}
