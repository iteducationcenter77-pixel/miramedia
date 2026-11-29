import type { Metadata } from "next";
import "../mirastudio/studio.css";
import "./admin.css";

export const metadata: Metadata = {
  title: { default: "MIRΛ Admin", template: "%s · MIRΛ Admin" },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return children;
}
