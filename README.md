<p align="left">
  <img src="assets/peepers-logo.svg" alt="Peepers" width="44" height="44" />
</p>

# Peepers

Free, open-source customer discovery and live website opportunity auditor for developers — **purely potential customers, zero job boards.**

[peepers.tech](https://peepers.tech) · [Deploy to Render](https://render.com/deploy?repo=https://github.com/mahdiebene/peepers)

---

## What it does

- **Strict customer-only gate** — Rejects W2 jobs, recruiters, and `[For Hire]` self-promo automatically.
- **Live website auditing** — Checks HTTPS, mobile viewport, TTFB, security headers, tech stack, SEO, booking/chat gaps, and public contacts.
- **7 sources, 7 presets** — Exa AI semantic search, OpenStreetMap local SMBs, Hacker News, Reddit, GitHub paid bounties, RSS, and target domains across Web Dev, E-Commerce, Mobile, AI Automation, SEO, Security/DevOps, and SaaS MVP.
- **Built-in Mini-CRM** — Real-time streaming scan UI, `0–100` scoring, auto-drafted pitches, portable SQLite (`sql.js` WASM), and CSV/JSON/Markdown export.

---

## Quickstart

Requires **Node.js >= 20**.

```bash
git clone https://github.com/mahdiebene/peepers.git
cd peepers
npm install
npm run build
npm start
```

Open `http://127.0.0.1:4173` and complete the 4-step profile setup.

## CLI

```bash
node dist/cli.js dashboard                    # Launch Web Dashboard & Mini-CRM
node dist/cli.js scan [--sources a,b]         # Run a customer discovery scan
node dist/cli.js audit <url> [--save]         # Live opportunity audit of one site
node dist/cli.js list [--tier hot]            # View saved prospects
node dist/cli.js export --format csv          # Export leads (csv, json, md)
node dist/cli.js watch [--interval 360]       # Continuous scheduled scans
```

## Configuration

Copy `.env.example` to `.env` if you want optional integrations:

- `EXA_API_KEY` — Enables Exa AI live buyer & business search. Add fallback keys via comma-separated `EXA_API_KEYS=key1,key2,key3` or `EXA_API_KEY_2`, `EXA_API_KEY_3`, etc.
- `GEMINI_API_KEY` / `GROQ_API_KEY` — Optional free-tier AI pitch refinement (or local Ollama).
- `PEEPERS_DISCORD_WEBHOOK`, `PEEPERS_SLACK_WEBHOOK`, `PEEPERS_TELEGRAM_BOT_TOKEN` — Optional scan alerts.
- `PEEPERS_DB_PATH`, `PEEPERS_CONFIG_PATH` — Custom storage paths (for persistent disks).

## Deploy

- **Render:** Click [Deploy to Render](https://render.com/deploy?repo=https://github.com/mahdiebene/peepers) (uses [`render.yaml`](render.yaml)) and set `EXA_API_KEY` if desired.
- **Docker:** `docker compose up -d`

## License

[MIT](LICENSE)
