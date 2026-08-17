# Docket

**Your inbox, triaged.** An AI email triage agent that reads incoming Gmail,
classifies it (Urgent / Action-Needed / Newsletter / Spam / FYI), drafts
replies for common questions, and gives you a calm dashboard to clear your
inbox in a couple of minutes a day.

> **Phase 1 status:** auth, sync, and the raw dashboard are wired end to end.
> Classification, drafting, rules, and analytics land in later phases — see
> the phase list in this repo's history/issues.

## Non-negotiables

- **Never auto-sends.** Docket drafts; you review and hit send.
- **Untrusted content stays data.** Email bodies are sanitized
  (`src/lib/sanitizer`) before anything reaches an LLM — HTML, scripts, and
  tracking pixels are stripped, and hidden/invisible text (the classic
  prompt-injection vector) is removed outright.
- **Least privilege.** Only `gmail.readonly` + `gmail.compose` scopes are
  requested — never full mailbox access.
- **Tokens encrypted at rest.** Gmail OAuth tokens are AES-256-GCM encrypted
  before they're written to Postgres (`src/lib/crypto.ts`).

## Tech stack

Next.js 16 (App Router, TypeScript) · Auth.js v5 (Google OAuth) · Neon
Postgres + Drizzle ORM · Gmail API · Tailwind v4 + hand-rolled shadcn-style
primitives · Framer Motion · Vercel Cron · Vercel AI SDK + Anthropic (from
Phase 2 onward).

## Deploying to Vercel

### 1. Create a Neon database

1. [neon.tech](https://neon.tech) → New Project.
2. Copy the **pooled** connection string — this is your `DATABASE_URL`.

### 2. Set up Google OAuth (Gmail scopes)

1. [Google Cloud Console](https://console.cloud.google.com/) → create/select
   a project → **APIs & Services → Library** → enable the **Gmail API**.
2. **APIs & Services → OAuth consent screen**:
   - User type: External (unless you have Workspace).
   - Add scopes: `.../auth/gmail.readonly` and `.../auth/gmail.compose`.
   - Add your own Google account under **Test users** — this lets you use
     Gmail scopes immediately without Google's verification review, as long
     as the app stays in "Testing" mode (fine for a personal tool; only
     needed if you ever publish it for other users).
3. **APIs & Services → Credentials → Create Credentials → OAuth client ID**:
   - Application type: Web application.
   - Authorized redirect URI: `https://<your-vercel-domain>/api/auth/callback/google`
     (add `http://localhost:3000/api/auth/callback/google` too, for local dev).
   - Copy the **Client ID** and **Client Secret**.

### 3. Generate secrets

```bash
openssl rand -base64 32   # -> AUTH_SECRET
openssl rand -base64 32   # -> TOKEN_ENCRYPTION_KEY
openssl rand -base64 32   # -> CRON_SECRET
```

### 4. Set environment variables

Copy `.env.example` to `.env.local` for local dev, and add the same keys to
your Vercel project (**Settings → Environment Variables**):

| Variable | Where it comes from |
| --- | --- |
| `DATABASE_URL` | Neon pooled connection string |
| `AUTH_SECRET` | `openssl rand -base64 32` |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Google Cloud OAuth client |
| `TOKEN_ENCRYPTION_KEY` | `openssl rand -base64 32` |
| `ANTHROPIC_API_KEY` | [console.anthropic.com](https://console.anthropic.com) (needed from Phase 2 on) |
| `CRON_SECRET` | `openssl rand -base64 32` — Vercel forwards it as a Bearer token to your cron route automatically once both are set |

### 5. Push the database schema

```bash
npm install
npm run db:push   # reads DATABASE_URL from .env.local
```

### 6. Deploy

```bash
vercel deploy
```

`vercel.json` already declares the cron job (`/api/cron/sync`, every 5
minutes). **Note:** the Hobby plan limits cron jobs to once per day — upgrade
to Pro (or trigger `/api/sync` manually from the dashboard) if you want
few-minutes-fresh sync on the free tier.

### 7. Sign in

Visit your deployed URL, sign in with the Google account you added as a test
user, and click **Sync now** on the dashboard.

## Local development

```bash
npm install
cp .env.example .env.local   # fill in the values above
npm run db:push
npm run dev
```

## Testing

```bash
npm test
```

Sanitizer tests (`src/lib/sanitizer/sanitizer.test.ts`) specifically cover
the prompt-injection defense: text hidden via `display:none`,
`visibility:hidden`, zero font-size, zero opacity, HTML comments, and
`<iframe>`/`<script>` payloads are all verified to never reach the sanitized
output.

## Phase 2 upgrade note: Gmail push notifications

Sync currently polls Gmail every few minutes via Vercel Cron. Gmail supports
push notifications via Cloud Pub/Sub (`users.watch`) for near-instant sync,
which is a documented future upgrade once polling frequency becomes a
bottleneck — it needs a Pub/Sub topic, a push subscription pointed at a
webhook route, and renewing the watch before its 7-day expiry.

## Project structure

```
src/
  app/
    (auth)/sign-in/          Sign-in page
    (dashboard)/             Protected dashboard (layout + inbox page)
    api/
      auth/[...nextauth]/    Auth.js route handler
      cron/sync/             Vercel Cron entrypoint (all connected accounts)
      sync/                  Manual "Sync now" trigger (current user)
      emails/                List emails for the current user
  components/
    ui/                      Hand-rolled shadcn-style primitives
    dashboard/                Stats strip, sync button, empty state
    triage/                  Email list/card
    layout/                  Sidebar, theme toggle, user menu
  lib/
    auth.ts                  Auth.js config (Google, least-privilege scopes)
    auth-adapter.ts          Encrypts tokens before the adapter persists them
    crypto.ts                AES-256-GCM token encryption
    db/                      Drizzle schema + client
    gmail/                   Gmail API client + sync pipeline
    sanitizer/               HTML/script/tracking-pixel/hidden-text stripper
  proxy.ts                   Route protection (Next 16's renamed middleware)
```
