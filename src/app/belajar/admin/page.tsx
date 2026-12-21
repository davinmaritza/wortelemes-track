import type { Metadata } from "next";
import LearningAdmin from "@/components/learning/LearningAdmin";

export const metadata: Metadata = { title: "Kelola ruang belajar" };
export default function LearningAdminPage() {
  return <LearningAdmin />;
}
