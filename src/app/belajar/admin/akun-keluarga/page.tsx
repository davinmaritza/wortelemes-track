import type { Metadata } from "next";
import LearningAdmin from "@/components/learning/LearningAdmin";

export const metadata: Metadata = { title: "Akun keluarga — Kelola ruang belajar" };
export default function LearningAdminUsersPage() {
  return <LearningAdmin initialTab="users" />;
}
