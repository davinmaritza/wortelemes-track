import type { Metadata, Viewport } from "next";
import "./learning.css";

export const metadata: Metadata = {
  title: {
    default: "Mulai dari あ — Wortelemes Belajar",
    template: "%s — Wortelemes Belajar",
  },
  description:
    "Ruang belajar bahasa Jepang bersama keluarga. Modul bacaan, audio, dan video yang bisa dipelajari dengan ritmemu sendiri.",
  manifest: "/belajar/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "Belajar Jepang",
    statusBarStyle: "default",
  },
  robots: {
    index: false,
    follow: false,
    googleBot: { index: false, follow: false },
  },
  icons: { icon: "/belajar/icon", apple: "/belajar/apple-icon" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f8f9f7",
};

export default function LearningLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
