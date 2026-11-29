import type { Metadata } from "next";
import { getSiteContent } from "@/lib/content.server";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "Terms for using MIRΛ Studio, the Institute Manager and the MIRΛ website.",
};

export default async function TermsPage() {
  const c = await getSiteContent();
  return (
    <article>
      <p className="eyebrow">Legal</p>
      <h1>Terms of Service</h1>
      <p className="updated">Last updated: 29 November 2026</p>

      <p>
        These terms apply to MIRΛ Studio, the Institute Manager and the website of MIRΛ Digital Marketing Agency, {c.address}. By creating an account or
        using these services you agree to them.
      </p>

      <h2>1. Accounts and approval</h2>
      <p>
        You must give accurate details when you sign up. New accounts are reviewed by MIRΛ and open only once approved. We may pause or close an account that
        breaks these terms or the rules of a connected platform. Keep your password private; you are responsible for activity in your account.
      </p>

      <h2>2. Your content</h2>
      <p>
        You own the content you create, upload and publish. You confirm you have the rights to it and that it follows the law and the rules of each platform
        you publish to (including Meta’s and LinkedIn’s community standards). You give MIRΛ permission to store and process your content only to provide the
        service — for example, to publish it at the time you schedule.
      </p>

      <h2>3. Connected social accounts</h2>
      <p>
        When you connect Facebook, Instagram or LinkedIn you authorise MIRΛ Studio to publish content you create or schedule to the Pages and accounts you
        select. You can disconnect at any time. Publishing depends on those platforms; if a platform is unavailable, changes its rules or rejects a post, MIRΛ
        Studio will show the reason, but we cannot guarantee that every post is published.
      </p>

      <h2>4. AI assistant</h2>
      <p>MIRΛ Agent suggests captions, plans and schedules. Always review suggestions before publishing — you are responsible for what is posted.</p>

      <h2>5. Institute Manager</h2>
      <p>
        Institutes are responsible for the student and fee records they enter and for having permission to store them. MIRΛ processes these records only to
        provide the service.
      </p>

      <h2>6. Acceptable use</h2>
      <p>Don’t use the services for spam, misleading or illegal content, to harm others, or to try to access other accounts’ data.</p>

      <h2>7. Fees</h2>
      <p>Paid plans and agency services are agreed separately. Prices on our website may change; agreed prices stay fixed for the agreed period.</p>

      <h2>8. Liability</h2>
      <p>
        We provide the services with care but “as is”. To the extent the law allows, MIRΛ is not liable for indirect losses, lost profits or problems caused by
        third-party platforms.
      </p>

      <h2>9. Changes and law</h2>
      <p>
        We may update these terms and will show the new date above. These terms are governed by the laws of India, with courts in Assam having jurisdiction.
      </p>

      <h2>10. Contact</h2>
      <p>
        <a href={`mailto:${c.email}`}>{c.email}</a>
        {c.phone ? ` · ${c.phone}` : ""}
      </p>
    </article>
  );
}
