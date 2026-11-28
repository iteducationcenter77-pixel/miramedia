# MIRΛ — website + MIRΛ Studio

Premium agency website for **MIRΛ Digital Marketing Agency** (Howly, Assam) and **MIRΛ Studio**, the in-house social media workspace with the MIRΛ Agent.

| Route | What it is |
| --- | --- |
| `/` | Public agency website (ivory / white / black brand palette, Montserrat + Inter) |
| `/mirastudio` | MIRΛ Studio dashboard |
| `/mirastudio/compose` | Create posts, reels, stories, carousels, videos with live preview |
| `/mirastudio/calendar` | Monthly content calendar |
| `/mirastudio/posts` | Queue, approvals, drafts |
| `/mirastudio/clients` | Clients and their linked social accounts |
| `/mirastudio/library` | Media library |
| `/mirastudio/analytics` | Content pipeline analytics |
| `/mirastudio/agent` | MIRΛ Agent — say it simply, it does the work |

## Run locally

```bash
npm install
npm run dev
```

## Environment variables (Vercel → Project → Settings → Environment Variables)

| Name | Purpose |
| --- | --- |
| `ANTHROPIC_API_KEY` | Turns on the Claude-powered MIRΛ Agent. Without it the agent runs in built-in offline mode (understands simple commands). |
| `STUDIO_PASSCODE` | Locks `/mirastudio` behind a team passcode. Leave empty to keep it open. |
| `MIRA_AGENT_MODEL` | Optional. Defaults to `claude-opus-5-5`. |

## Editing agency details

Contact email, phone, WhatsApp, address and package prices live in `lib/site.ts`.

## How data is stored

Studio data (clients, posts, media) is saved in the browser (localStorage). Use **Settings → Export backup** to move it between devices. A shared database and live publishing to Instagram / Facebook / LinkedIn / YouTube are the next steps — they need each platform's developer app approval.
