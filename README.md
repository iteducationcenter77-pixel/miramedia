# MIRΛ — website, MIRΛ Studio, Institute Manager and MIRΛ Admin

One Next.js app on Vercel (`miramedia.vercel.app`), one Supabase database (project **VSA**).

| Route | What it is |
| --- | --- |
| `/` | Public agency website. Contact details, brand line and packages come from MIRΛ Admin; enquiries are saved to the database. |
| `/mirastudio` | MIRΛ Studio — social media platform. People create an account, wait for approval, then plan, create and schedule content for their clients with the MIRΛ Agent. |
| `/institutemanager/` | Institute Manager (fees, attendance, exams, ID cards). The original static app, unchanged apart from the QR link following the address it's served from. Its admin console is `/institutemanager/admin`. |
| `/admin` | MIRΛ Admin — approve/pause Studio users and institutes, edit website content, read enquiries, manage administrators. |

## Database (Supabase project VSA)

- **Institute Manager tables** (`profiles`, `students`, `payments`, … and `app_superadmins`) are untouched. Their schema lives in the Vsmart repo.
- **MIRΛ tables** are prefixed `mira_` — see [`supabase/mira_schema.sql`](supabase/mira_schema.sql):
  - `mira_accounts` — Studio accounts and their approval status
  - `mira_clients`, `mira_posts`, `mira_media`, `mira_activity` — each account's Studio data (owner-only, only while approved)
  - `mira_site` — website content edited in /admin
  - `mira_leads` — website enquiries
  - Storage bucket `mira-media` — Studio images (`<user id>/…`)
- **Administrators** are the same list for everything: `app_superadmins`. Add/remove them in /admin → Administrators.
- **Sign-up trigger** `handle_new_user()`: sign-ups from Studio (metadata `app = mira_studio`) get a Studio account; every other sign-up runs the original Institute Manager code.

## Environment variables (Vercel → Project → Settings → Environment Variables)

| Name | Purpose |
| --- | --- |
| `ANTHROPIC_API_KEY` | Turns on the Claude-powered MIRΛ Agent. Without it the agent runs in built-in offline mode. |
| `MIRA_AGENT_MODEL` | Optional. Defaults to `claude-opus-5-5`. |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_KEY` | Optional overrides; default to the VSA project and its publishable key. |

## Supabase settings (one-time)

Authentication → URL Configuration → **Redirect URLs**: add `https://miramedia.vercel.app/**` so sign-up and password-reset emails from Studio and `/institutemanager/` come back to this site.

## Run locally

```bash
npm install
npm run dev
```
