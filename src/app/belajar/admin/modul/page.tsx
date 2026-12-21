import type { Metadata } from "next";
import LearningAdmin from "@/components/learning/LearningAdmin";

export const metadata: Metadata = { title: "Modul — Kelola ruang belajar" };
export default function LearningAdminModulPage() {
  return <LearningAdmin initialTab="modules" />;
}
