import { StudioShell } from "@/components/studio/Shell";

export default function StudioAppLayout({ children }: { children: React.ReactNode }) {
  return <StudioShell>{children}</StudioShell>;
}
