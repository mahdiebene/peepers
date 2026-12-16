# Peepers

**100% free, open-source customer discovery & website opportunity-audit automation for developers — purely potential customers, zero job boards.**

Live site: [peepers.tech](https://peepers.tech) · Repo: [github.com/mahdiebene/peepers](https://github.com/mahdiebene/peepers)

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/mahdiebene/peepers)

Peepers helps freelance developers, indie consultants, and dev studios automatically find **paying customers** who genuinely need their specific area of expertise (Web Dev, E-Commerce/Shopify, Mobile Apps, AI Automation, Technical SEO, Security/DevOps, or SaaS MVPs) — without paying for scraping APIs, lead databases, or SaaS CRMs.

---

## Why Peepers?

Most "lead finders" either charge $50–$200/mo or dump full-time W2 job postings and `[For Hire]` developer spam into your inbox. **Peepers is strictly customer-only:**

1. **Zero Job Boards / Strict Customer-Only Gate** — Automatically rejects W2/full-time employment listings, recruiters, and other developers self-promoting (`[For Hire]`, `"hire me"`, Greenhouse/Lever/Workday job links).
2. **Expertise-Driven Opportunity Auditing** — Discovers real local SMBs (via free OpenStreetMap data) or prospect domains and audits their live public websites in real time to uncover concrete, pitchable problems matching *your* exact skills:
   - Missing website altogether or unreachable/broken SSL
   - No HTTPS or missing security headers (HSTS, CSP, X-Frame-Options)
   - Missing mobile viewport (`<meta name="viewport">`) or slow TTFB
   - Outdated copyright/legacy builders (Wix, Weebly, GoDaddy, older WordPress)
   - Missing online booking, live chat/AI lead capture, e-commerce checkout, SEO tags, or analytics
   - Automatically extracts publicly listed contact emails, phone numbers, contact pages, and social links
3. **High-Intent Buyer Signals & Exa AI Search** — Combines optional **Exa AI semantic web search** (`EXA_API_KEY`) with free public feeds (Reddit RSS/JSON, Hacker News Algolia API, GitHub Paid/Bounty Issues, custom RSS/Atom launch feeds) strictly for business owners and founders looking to hire a builder/consultant, extracting budget mentions automatically.
4. **Tailored Non-Spammy Pitch Drafts (Works Offline + Optional Free AI)** — Generates concrete, value-first outreach drafts referencing the exact pain points detected. Optionally plugs into **local Ollama**, **Gemini free tier**, or **Groq** for AI qualification and personalized pitches.
5. **All-in-One Workflow** — Use the **CLI**, the built-in **Local Mini-CRM Web Dashboard**, **Docker**, or the included **Zero-Server GitHub Actions** workflow for free scheduled Discord/Slack/Telegram alerts forever.

---

## Built-in Developer Expertise Presets

| Preset ID | Area of Expertise | What Customers It Finds |
| :--- | :--- | :--- |
| `web-dev` | Web Design & Full-Stack Dev | Local businesses with no website, broken/non-mobile/outdated sites + founders commissioning sites |
| `ecommerce` | Shopify & E-Commerce | Retail shops without online checkout, slow stores, WooCommerce/Shopify buyers |
| `mobile-app` | iOS / Android / Flutter / RN | Booking-heavy businesses (gyms, salons, clinics) + founders seeking app builders |
| `ai-automation` | AI Agents & Workflow Automation | Service businesses lacking 24/7 chat or online booking + owners asking to automate workflows |
| `seo-performance` | Technical SEO & Speed | Live sites with missing meta/OG/Schema tags, slow TTFB, no analytics |
| `security-devops` | Web Security, SSL & DevOps | Sites lacking HTTPS or security headers, downtime issues, startups seeking infra help |
| `saas-mvp` | SaaS & MVP Product Builder | Founders looking to pay for MVPs, custom dashboards, APIs, and paid GitHub bounties |

---

## 2-Minute Quickstart

**Requirements:** Node.js `>= 20` (zero native C++ dependencies — works out of the box on Windows, macOS, and Linux).

```bash
# 1. Install dependencies & build
npm install
npm run build

# 2. Generate a config tailored to your expertise & target city
node dist/cli.js init --preset web-dev --city "Austin, Texas" --name "Your Studio"

# 3. Run your first 100% free customer scan
node dist/cli.js scan

# 4. Launch the interactive Mini-CRM Web Dashboard
node dist/cli.js dashboard
# Open http://127.0.0.1:4173
```

### Audit Any Prospect Website Instantly

Want to check a single prospect before reaching out?

```bash
node dist/cli.js audit https://example-clinic.com --category dentist --save
```

Peepers audits HTTPS, mobile viewport, speed, tech stack, SEO, security headers, booking/chat widgets, extracts public contacts, scores the opportunity against your expertise, and drafts a tailored outreach message.

---

## CLI Commands

```bash
peepers presets                              # List all built-in expertise presets
peepers init --preset <id> --city "<city>"   # Create peepers.config.yaml
peepers scan [--sources a,b] [--export md]   # Discover, audit, qualify & alert on new customers
peepers audit <url> [--category <cat>]       # Instant live audit of one prospect website
peepers list [--status new] [--tier hot]     # Inspect stored leads in your terminal
peepers export --format csv --out leads.csv  # Export CRM leads as CSV, JSON, or Markdown digest
peepers dashboard [--port 4173]              # Start local Web Dashboard & Mini-CRM
peepers watch [--interval 360]               # Run scheduled automated scans continuously
```

---

## Deploy on Render (1-Click Blueprint)

Peepers ships with a ready-to-deploy [`render.yaml`](render.yaml) Blueprint:

1. Click **Deploy to Render** above (or go to **Render Dashboard → New → Blueprint** and select `mahdiebene/peepers`).
2. Add your optional `EXA_API_KEY` environment variable when prompted to enable Exa AI live buyer search.
3. Render automatically builds (`npm ci --include=dev && npm run build`), runs `npm start`, binds `0.0.0.0:$PORT`, and checks `/api/health`.
4. To connect a custom domain (e.g. `peepers.tech`), open **Service → Settings → Custom Domains** in Render, add your domain, and copy the DNS `A` / `CNAME` records into your registrar.

> **Note on Render Free Tier:** Free Render web services use an ephemeral filesystem, so `peepers.config.yaml` and `data/peepers.db` reset after a spin-down or redeploy. To persist data across restarts on Render, attach a Render Persistent Disk (e.g. mounted at `/var/data`) and set `PEEPERS_DB_PATH=/var/data/peepers.db` and `PEEPERS_CONFIG_PATH=/var/data/peepers.config.yaml`.

---

## Free Zero-Server Automation (GitHub Actions)

Run Peepers twice daily **for $0 forever** with zero servers:

1. Fork this repository.
2. Copy `peepers.config.example.yaml` to `peepers.config.yaml`, customize your expertise, target cities, and subreddits, and commit it to your private fork.
3. Add one or more optional **Repository Secrets** in **Settings → Secrets and variables → Actions**:
   - `PEEPERS_DISCORD_WEBHOOK` — Discord channel webhook URL
   - `PEEPERS_SLACK_WEBHOOK` — Slack incoming webhook URL
   - `PEEPERS_TELEGRAM_BOT_TOKEN` & `PEEPERS_TELEGRAM_CHAT_ID` — Telegram bot alerts
   - `PEEPERS_GENERIC_WEBHOOK` — Connect to n8n, Make, Zapier, or your own backend
   - `GEMINI_API_KEY` or `GROQ_API_KEY` — Optional free-tier AI pitch enhancement
4. Enable `.github/workflows/peepers-scan.yml`. GitHub Actions caches `data/peepers.db` between runs so you are **only notified about brand-new, high-scoring potential customers**, and uploads a clean Markdown digest artifact every run.

---

## Architecture

```text
peepers.config.yaml (Developer Expertise Profile + Free Sources)
        │
        ▼
┌────────────────────────────────────────────────────────┐
│ Modular Free Source Plugins (src/sources/)             │
│  • exa-buyers       (Exa AI semantic buyer search)     │
│  • local-business   (OpenStreetMap + Website Auditor)  │
│  • domain-audit     (Target domain list / CSV auditor) │
│  • reddit-buyers    (Public RSS/JSON buyer signals)    │
│  • hn-buyers        (Algolia HN API founder signals)   │
│  • github-bounties  (Paid/bounty GitHub issues)        │
│  • rss-signals      (Custom RSS/Atom + site auditor)   │
└─────────────────────────┬──────────────────────────────┘
                          ▼
┌────────────────────────────────────────────────────────┐
│ Strict Customer-Only Qualification Engine (src/core/)  │
│  1. Rejects W2 jobs, recruiters, and [For Hire] spam   │
│  2. Scores pain points, budgets, contactability (0-100)│
│  3. Generates value-first tailored outreach pitch      │
│  4. Optional free AI refinement (Ollama / Gemini/Groq) │
└─────────────────────────┬──────────────────────────────┘
                          ▼
┌────────────────────────────────────────────────────────┐
│ Portable SQLite CRM + Outputs                          │
│  • Deduplicated SQLite DB (sql.js, zero native builds) │
│  • Local Mini-CRM Web Dashboard (peepers dashboard)    │
│  • Discord / Slack / Telegram / Custom Webhook alerts  │
│  • CSV / JSON / Markdown Digest exports                │
└────────────────────────────────────────────────────────┘
```

---

## Responsible & Ethical Outreach

Peepers is designed to help independent developers find real problems they can genuinely solve — **not** to spam people.
- Only queries public APIs, RSS/Atom feeds, and public homepages with respectful rate-limiting and an honest `User-Agent`.
- Never bypasses login walls, paywalls, or CAPTCHAs.
- Always review drafts and send thoughtful, genuine, helpful messages (and respect opt-outs / local outreach laws such as CAN-SPAM and GDPR).

---

## Contributing

Contributions are warmly welcomed! Adding a new free customer source plugin takes ~40 lines of TypeScript. See [CONTRIBUTING.md](CONTRIBUTING.md) for the plugin interface and test workflow.

## License

MIT — see [LICENSE](LICENSE).
