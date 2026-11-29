import type { Metadata } from "next";
import { getSiteContent } from "@/lib/content.server";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How MIRΛ Digital Marketing Agency collects, uses and protects personal data across its website, MIRΛ Studio and Institute Manager.",
};

export default async function PrivacyPage() {
  const c = await getSiteContent();
  return (
    <article>
      <p className="eyebrow">Legal</p>
      <h1>Privacy Policy</h1>
      <p className="updated">Last updated: 29 November 2026</p>

      <p>
        This policy explains how MIRΛ Digital Marketing Agency (“MIRΛ”, “we”, “us”), {c.address}, collects, uses and protects personal data when you use
        our website miramedia.vercel.app (and miramedia.in), the MIRΛ Studio social media platform and the Institute Manager. We follow India’s Digital
        Personal Data Protection Act, 2023 and the policies of the platforms we connect to.
      </p>

      <h2>1. Data we collect</h2>
      <ul>
        <li>
          <b>Website enquiries:</b> your name, business name, phone number, the service you’re interested in and your message.
        </li>
        <li>
          <b>MIRΛ Studio accounts:</b> name, email address, phone number, business name and password (stored only as a secure hash by our authentication
          provider).
        </li>
        <li>
          <b>Content you create in Studio:</b> brands, captions, hashtags, photos and videos you upload, schedules and activity history.
        </li>
        <li>
          <b>Connected social media accounts:</b> when you connect Facebook, Instagram or LinkedIn, we receive — with your permission — the IDs, names, usernames
          and profile pictures of the Pages and accounts you choose, and access tokens that let MIRΛ Studio publish on your behalf. We also store the result
          of each publish (post ID and link).
        </li>
        <li>
          <b>Institute Manager:</b> institutes store records of their students, courses, fees, attendance and exams. The institute decides what is stored; we
          process it only to provide the service to that institute.
        </li>
      </ul>

      <h2>2. How we use Facebook, Instagram and LinkedIn data</h2>
      <p>Data received through the Meta (Facebook and Instagram) and LinkedIn platforms is used only to:</p>
      <ul>
        <li>show you which Pages and accounts are connected to your Studio workspace;</li>
        <li>publish the posts, reels, stories and carousels that you create and schedule, at the time you choose;</li>
        <li>show you whether each post was published and link to it.</li>
      </ul>
      <p>
        We do not read your private messages, we do not post anything you did not create or schedule, we do not sell or share this data with advertisers or
        data brokers, and we do not use it to build profiles of you or your followers. Access tokens are kept on our servers only and are never sent to web
        browsers.
      </p>

      <h2>3. Other uses</h2>
      <ul>
        <li>To create and secure your account, and to approve or pause access.</li>
        <li>To reply to enquiries and provide our agency services.</li>
        <li>
          MIRΛ Agent (AI assistant): when you ask the agent for help, the text of your request and basic workspace details (brand names, notes and post titles)
          are processed by our AI provider (Anthropic) to write captions and plans. They are not used to train AI models.
        </li>
      </ul>

      <h2>4. Where data is stored</h2>
      <p>
        Data is stored with our service providers: Supabase (database, authentication and file storage), Vercel (website hosting) and Anthropic (AI
        processing). They act on our instructions and protect data with encryption in transit and at rest.
      </p>

      <h2>5. How long we keep data</h2>
      <p>
        We keep your data while your account is active. When you disconnect a social account, its access token is deleted immediately. When your account is
        deleted, your workspace, uploaded files, connected accounts and tokens are deleted within 30 days, except where the law requires us to keep records.
      </p>

      <h2>6. Your rights</h2>
      <p>
        You can access, correct or delete your personal data, withdraw consent and disconnect any social account at any time — in MIRΛ Studio → Accounts, or
        from the platform itself (Facebook Settings → Business Integrations, LinkedIn Settings → Data privacy → Permitted services). See our{" "}
        <a href="/data-deletion">data deletion instructions</a>.
      </p>

      <h2>7. Security</h2>
      <p>
        Each account can only see its own data, enforced by the database. Secrets are stored encrypted, and new Studio accounts are reviewed by MIRΛ before
        they open.
      </p>

      <h2>8. Contact</h2>
      <p>
        Questions or requests: <a href={`mailto:${c.email}`}>{c.email}</a>
        {c.phone ? ` · ${c.phone}` : ""} · {c.address}. Grievance officer: {c.founder}, Founder.
      </p>
    </article>
  );
}
