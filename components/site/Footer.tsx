import { MiraLockup, MiraWord } from "@/components/brand";
import { site, type SiteContent } from "@/lib/site";

export function SiteFooter({ c }: { c: SiteContent }) {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-top">
          <div className="footer-brand">
            <MiraLockup dark size={22} />
            <p>{c.tagline}</p>
          </div>
          <div className="footer-cols">
            <div>
              <h4>Agency</h4>
              <a href="/#method">Method</a>
              <a href="/#services">Services</a>
              <a href="/#work">Work</a>
              <a href="/#packages">Packages</a>
              <a href="/blog">Blog</a>
            </div>
            <div>
              <h4>Studio</h4>
              <a href="/mirastudio">MIRΛ Studio</a>
              <a href="/mirastudio/agent">MIRΛ Agent</a>
              <a href="/institutemanager/">Institute Manager</a>
            </div>
            <div>
              <h4>Contact</h4>
              <a href={`mailto:${c.email}`}>{c.email}</a>
              <span>{c.address}</span>
            </div>
          </div>
        </div>
        <div className="footer-word" aria-hidden="true">
          <MiraWord weight={300} />
        </div>
        <div className="footer-bottom">
          <span>
            © {new Date().getFullYear()} {site.legalName}. {site.formerly}.
          </span>
          <span className="footer-legal">
            <a href="/privacy">Privacy</a>
            <a href="/terms">Terms</a>
            <a href="/data-deletion">Data deletion</a>
          </span>
        </div>
      </div>
    </footer>
  );
}
