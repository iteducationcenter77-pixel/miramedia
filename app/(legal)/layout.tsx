import Link from "next/link";
import { MiraLockup } from "@/components/brand";
import { getSiteContent } from "@/lib/content.server";
import "./legal.css";

export default async function LegalLayout({ children }: { children: React.ReactNode }) {
  const c = await getSiteContent();
  return (
    <div className="legal">
      <header className="legal-top">
        <Link href="/" aria-label="MIRΛ home">
          <MiraLockup size={18} />
        </Link>
        <nav>
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms</Link>
          <Link href="/data-deletion">Data deletion</Link>
        </nav>
      </header>
      <main className="legal-main">{children}</main>
      <footer className="legal-foot">
        <span>
          © {new Date().getFullYear()} MIRΛ Digital Marketing Agency · {c.address}
        </span>
        <a href={`mailto:${c.email}`}>{c.email}</a>
      </footer>
    </div>
  );
}
