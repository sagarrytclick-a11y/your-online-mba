# Your Online MBA

Next.js 16 marketing site + enquiry engine (forms → MongoDB + email), admin
dashboard, and an OpenRouter-powered CourseMate chat. Deployed on **Cloudflare
Workers** with [`@opennextjs/cloudflare`](https://opennext.js.org/cloudflare).

## Local development

```bash
npm install
cp .env.example .env   # fill in the values
npm run dev            # http://localhost:3000
```

Useful commands:

| Command | What it does |
| --- | --- |
| `npm run dev` | Next.js dev server (Node runtime) |
| `npm run build` | Plain Next.js production build |
| `npm run lint` | ESLint |
| `npm run preview` | Build + run the real Worker locally (workerd) |
| `npm run deploy` | Build + deploy to Cloudflare Workers |
| `npm run cf-typegen` | Generate `cloudflare-env.d.ts` binding types |

## Environment variables

See `.env.example`. These are server-side secrets — never commit them.

| Variable | Required | Purpose |
| --- | --- | --- |
| `MONGODB_URI` | yes | MongoDB Atlas connection string |
| `EMAIL_USER` / `EMAIL_PASS` | yes | Gmail address + App Password used to send leads |
| `EMAIL_TO` / `EMAIL_CC` / `EMAIL_BCC` | yes | Lead notification recipients (comma-separated) |
| `ADMIN_USERNAME` / `ADMIN_PASSWORD` | yes | `/admin` login |
| `JWT_SECRET` | yes | Min 32 chars; signs the admin session cookie |
| `OPENROUTER_API_KEY` / `OPENROUTER_MODEL` | for chat | CourseMate AI |
| `SMTP_HOST` / `SMTP_PORT` | no | Reserved; mailer currently uses Gmail |

## Deploy to Cloudflare Workers

### 1. One-time setup

```bash
npx wrangler login
```

The Worker name lives in [`wrangler.jsonc`](./wrangler.jsonc) as
`your-online-mba`. Change it there if you want a different name, and keep the
`WORKER_SELF_REFERENCE` service name in sync.

### 2. Push production secrets

Secrets are stored on the Worker, not in the repo. Run these once (and again
whenever a value changes):

```bash
npx wrangler secret put MONGODB_URI
npx wrangler secret put EMAIL_USER
npx wrangler secret put EMAIL_PASS
npx wrangler secret put EMAIL_TO
npx wrangler secret put EMAIL_CC
npx wrangler secret put EMAIL_BCC
npx wrangler secret put ADMIN_USERNAME
npx wrangler secret put ADMIN_PASSWORD
npx wrangler secret put JWT_SECRET
npx wrangler secret put OPENROUTER_API_KEY
npx wrangler secret put OPENROUTER_MODEL
```

### 3. Deploy

```bash
npm run deploy
```

That builds the Next.js app, repackages it into a Worker via OpenNext, and
publishes it. The first deploy creates the Worker; subsequent deploys update it.

- Local Worker preview: `npm run preview`
- Live logs: `npx wrangler tail`
- Dashboard: Cloudflare → Workers & Pages → `your-online-mba`

> **Heads-up:** a local `npm run deploy` compiles your `.env` values into the
> Worker as runtime fallbacks (OpenNext behaviour). Worker secrets set with
> `wrangler secret put` take precedence at runtime. To keep secrets out of the
> build entirely, deploy from GitHub Actions (no `.env` in CI) or temporarily
> move `.env` aside while building.

### 4. Custom domain

Uncomment `routes` in `wrangler.jsonc`:

```jsonc
"routes": [
  { "pattern": "yourdomain.com", "custom_domain": true }
]
```

or add the domain from the Worker's **Settings → Domains & Routes** page.

## Continuous deployment (optional)

[`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml) deploys on
every push to `main`. Add these repository secrets:

- `CLOUDFLARE_API_TOKEN` — token with **Workers Scripts: Edit** permission
- `CLOUDFLARE_ACCOUNT_ID` — from the Cloudflare dashboard URL

Runtime secrets (MongoDB, SMTP, JWT…) still live on the Worker; the workflow
only deploys code.

## Cloudflare notes / gotchas

- **MongoDB**: Atlas is reached over TCP (`node:net` / `node:tls`), enabled by
  the `2026-12-01` compatibility date. Cloudflare's outbound TCP IPs are not
  published, so Atlas Network Access must allow `0.0.0.0/0` (or your own
  egress proxy). Each Worker isolate opens its own pool — fine for a lead-gen
  site, but use a Durable Object if traffic grows.
- **Email**: Nodemailer sends through Gmail SMTP over TCP. Use a Gmail App
  Password (2FA required); normal account passwords will not work.
- **Rate limiting**: `app/lib/rate-limit.ts` is in-memory, so limits are per
  isolate and best-effort. Move to KV/Durable Objects if you need strict limits.
- **Images**: `next/image` is set to `unoptimized` so no extra binding is
  required. Enable Cloudflare Images + the `IMAGES` binding later for on-the-fly
  resizing.
- **Bundle size**: the free Workers plan has a 3 MiB compressed limit. If the
  build is bigger, use the Workers Paid plan (10 MiB) or trim dependencies.
