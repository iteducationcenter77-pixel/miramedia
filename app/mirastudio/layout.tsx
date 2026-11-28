import type { Metadata } from "next";
import "./studio.css";

export const metadata: Metadata = {
  title: { default: "MIRΛ Studio", template: "%s · MIRΛ Studio" },
  description: "MIRΛ Studio — plan, create, approve and schedule social media for every client.",
  robots: { index: false, follow: false },
};

export default function StudioRootLayout({ children }: { children: React.ReactNode }) {
  return children;
}
