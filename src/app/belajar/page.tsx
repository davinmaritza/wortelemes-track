import { Suspense } from "react";
import LearningHub from "@/components/learning/LearningHub";

export default function LearningPage() {
  return (
    <Suspense
      fallback={
        <div className="learn-app learn-page-loading" role="status">
          Menyiapkan ruang belajar…
        </div>
      }
    >
      <LearningHub />
    </Suspense>
  );
}
