import type { Metadata } from "next";
import { getSiteContent } from "@/lib/content.server";

export const metadata: Metadata = {
  title: "Data Deletion Instructions",
  description: "How to remove your data and disconnect Facebook, Instagram or LinkedIn from MIRΛ Studio.",
};

export default async function DataDeletionPage() {
  const c = await getSiteContent();
  const subject = encodeURIComponent("Delete my MIRΛ data");
  return (
    <article>
      <p className="eyebrow">Your data</p>
      <h1>Data Deletion Instructions</h1>
      <p className="updated">Last updated: 29 November 2026</p>

      <p>You can remove the data MIRΛ Studio holds about you at any time, in any of these ways.</p>

      <h2>1. Disconnect a social account (instant)</h2>
      <ol>
        <li>
          Sign in at <a href="/mirastudio">miramedia.vercel.app/mirastudio</a> and open <b>Accounts</b>.
        </li>
        <li>
          Click the bin icon next to the Facebook Page, Instagram account or LinkedIn profile, and confirm <b>Disconnect</b>.
        </li>
      </ol>
      <p>Its access token and account details are deleted from our systems immediately.</p>

      <h2>2. Remove MIRΛ Studio from Facebook or Instagram</h2>
      <ol>
        <li>
          On Facebook, go to <b>Settings &amp; privacy → Settings → Business Integrations</b> (on Instagram: <b>Settings → Website permissions → Apps and websites</b>).
        </li>
        <li>
          Find <b>MIRΛ Studio</b> and click <b>Remove</b>.
        </li>
      </ol>
      <p>Our access stops at once. To also delete the data we already hold, follow step 3.</p>

      <h2>3. Delete everything</h2>
      <div className="callout">
        Email{" "}
        <a href={`mailto:${c.email}?subject=${subject}`}>
          {c.email}
        </a>{" "}
        from the email address of your account with the subject <b>“Delete my MIRΛ data”</b>. We delete your account, workspace, uploaded files, connected
        accounts and tokens within 30 days and confirm by email.
      </div>

      <h2>Questions</h2>
      <p>
        Contact <a href={`mailto:${c.email}`}>{c.email}</a>
        {c.phone ? ` or ${c.phone}` : ""}. Read more in our <a href="/privacy">Privacy Policy</a>.
      </p>
    </article>
  );
}
