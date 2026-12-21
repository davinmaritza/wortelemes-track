import type { Metadata } from "next";
import LearningAdmin from "@/components/learning/LearningAdmin";

export const metadata: Metadata = { title: "Akun saya — Kelola ruang belajar" };
export default function LearningAdminAccountPage() {
  return <LearningAdmin initialAccountOpen />;
}
