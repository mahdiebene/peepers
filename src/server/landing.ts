export function renderLandingHtml(): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Peepers — Find paying customers for your dev skills</title>
  <meta
    name="description"
    content="Free, open-source customer discovery and live website opportunity auditor for independent developers. Purely potential customers, zero job boards."
  />
  <meta property="og:title" content="Peepers — Find paying customers for your dev skills" />
  <meta
    property="og:description"
    content="Free, open-source customer discovery and live website opportunity auditor for independent developers. Purely potential customers, zero job boards."
  />
  <meta property="og:type" content="website" />
  <meta property="og:url" content="https://peepers.tech" />
  <link rel="canonical" href="https://peepers.tech" />
  <link rel="icon" type="image/svg+xml" href="/assets/peepers-icon.svg" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
  <style>
    :root {
      --bg-dark: #16181f;
      --bg-dark-elev: rgba(28, 31, 40, 0.88);
      --bg-light: #f3f4f6;
      --bg-light-elev: rgba(247, 248, 250, 0.92);
      --ink-light: #f2f3f6;
      --ink-light-muted: #b6bdcc;
      --ink-dark: #16181f;
      --ink-dark-muted: #4a5060;
      --accent: #ff4f17;
      --accent-hover: #e54310;
      --hairline-dark: rgba(242, 244, 248, 0.10);
      --hairline-light: rgba(22, 24, 31, 0.09);
      --font-sans: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    }

    * { box-sizing: border-box; margin: 0; padding: 0; }
    html { scroll-behavior: smooth; overflow-x: clip; }
    body {
      font-family: var(--font-sans);
      background: var(--bg-dark);
      color: var(--ink-light);
      -webkit-font-smoothing: antialiased;
      line-height: 1.5;
      overflow-x: clip;
    }
    a { color: inherit; text-decoration: none; }

    .container {
      max-width: 1120px;
      margin: 0 auto;
      padding: 0 28px;
    }

    /* Top Nav */
    .nav {
      position: sticky;
      top: 0;
      z-index: 40;
      background: rgba(22, 24, 31, 0.82);
      backdrop-filter: blur(18px) saturate(140%);
      -webkit-backdrop-filter: blur(18px) saturate(140%);
      border-bottom: 1px solid var(--hairline-dark);
    }
    .nav-inner {
      height: 68px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
    }
    .brand {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      font-size: 20px;
      font-weight: 700;
      letter-spacing: -0.04em;
    }
    .nav-links {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    /* Borderless Pill Buttons */
    .pill-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      padding: 10px 20px;
      border-radius: 9999px;
      border: none;
      font-family: var(--font-sans);
      font-size: 14.5px;
      font-weight: 600;
      letter-spacing: -0.015em;
      cursor: pointer;
      transition: background-color 0.14s ease, transform 0.12s ease;
      white-space: nowrap;
    }
    .pill-btn:active { transform: scale(0.98); }
    .pill-btn-lg {
      padding: 13px 26px;
      font-size: 16px;
    }
    .pill-accent {
      background: var(--accent);
      color: #f8f9fb;
    }
    .pill-accent:hover { background: var(--accent-hover); }
    .pill-light {
      background: #f2f3f6;
      color: #16181f;
    }
    .pill-light:hover { background: #e2e5ed; }
    .pill-ghost-dark {
      background: rgba(242, 243, 246, 0.10);
      color: var(--ink-light);
    }
    .pill-ghost-dark:hover { background: rgba(242, 243, 246, 0.16); }
    .pill-text-dark {
      background: transparent;
      color: var(--ink-light-muted);
      padding: 10px 14px;
    }
    .pill-text-dark:hover { color: var(--ink-light); background: rgba(242, 243, 246, 0.08); }
    .pill-dark {
      background: #16181f;
      color: #f5f6f8;
    }
    .pill-dark:hover { background: #292d3a; }

    /* Hero Section */
    .hero {
      position: relative;
      overflow: hidden;
      padding: 88px 0 76px;
      background:
        radial-gradient(circle at 80% 18%, rgba(255, 79, 23, 0.16), transparent 44%),
        linear-gradient(135deg, rgba(22, 24, 31, 0.90), rgba(22, 24, 31, 0.78)),
        url('/assets/bg-dark.jpg') center/cover no-repeat;
      border-bottom: 1px solid var(--hairline-dark);
    }
    .kicker {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 7px 16px;
      border-radius: 9999px;
      background: rgba(242, 243, 246, 0.10);
      color: #dce0ea;
      font-size: 13.5px;
      font-weight: 600;
      letter-spacing: -0.01em;
      margin-bottom: 24px;
    }
    .kicker-dot {
      width: 7px;
      height: 7px;
      border-radius: 9999px;
      background: var(--accent);
    }
    .hero h1 {
      font-size: clamp(40px, 6vw, 68px);
      font-weight: 700;
      letter-spacing: -0.045em;
      line-height: 1.03;
      max-width: 820px;
      margin-bottom: 20px;
    }
    .hero h1 .accent { color: var(--accent); }
    .hero-sub {
      font-size: clamp(17px, 2.2vw, 20px);
      color: var(--ink-light-muted);
      max-width: 680px;
      line-height: 1.5;
      letter-spacing: -0.015em;
      margin-bottom: 32px;
    }
    .hero-ctas {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
      margin-bottom: 44px;
    }

    /* Live Try-It-Now Inspector Card */
    .try-card {
      background: var(--bg-dark-elev);
      backdrop-filter: blur(18px) saturate(140%);
      -webkit-backdrop-filter: blur(18px) saturate(140%);
      border: 1px solid var(--hairline-dark);
      border-radius: 24px;
      padding: 24px 26px;
      max-width: 840px;
      box-shadow: 0 24px 60px rgba(0, 0, 0, 0.35);
    }
    .try-label {
      font-size: 13.5px;
      font-weight: 600;
      color: var(--ink-light-muted);
      margin-bottom: 12px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }
    .try-form {
      display: flex;
      gap: 10px;
      flex-wrap: wrap;
    }
    .try-input {
      flex: 1;
      min-width: 240px;
      padding: 13px 20px;
      border-radius: 9999px;
      border: none;
      background: rgba(242, 243, 246, 0.10);
      color: var(--ink-light);
      font-family: var(--font-sans);
      font-size: 15.5px;
      font-weight: 500;
    }
    .try-input::placeholder { color: #8c94a8; }
    .try-input:focus {
      outline: 2px solid rgba(255, 79, 23, 0.5);
      background: rgba(242, 243, 246, 0.14);
    }
    .try-result {
      display: none;
      margin-top: 18px;
      padding-top: 18px;
      border-top: 1px solid var(--hairline-dark);
    }
    .try-result.visible { display: block; }
    .try-result-top {
      display: flex;
      align-items: center;
      gap: 16px;
      margin-bottom: 12px;
    }
    .try-score {
      width: 56px;
      height: 56px;
      border-radius: 15px;
      background: #f2f3f6;
      color: #16181f;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .try-score-num {
      font-size: 21px;
      font-weight: 700;
      line-height: 1;
      font-variant-numeric: tabular-nums;
    }
    .try-score-tier {
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      color: var(--accent);
      margin-top: 2px;
    }
    .try-chips {
      display: flex;
      flex-wrap: wrap;
      gap: 7px;
      margin-bottom: 12px;
    }
    .try-chip {
      padding: 5px 12px;
      border-radius: 9999px;
      background: rgba(242, 243, 246, 0.10);
      color: #e4e7ee;
      font-size: 13px;
      font-weight: 500;
    }
    .try-chip-hot {
      background: rgba(255, 79, 23, 0.20);
      color: #ff8c66;
      font-weight: 600;
    }
    .try-pitch {
      background: rgba(242, 243, 246, 0.06);
      border-radius: 14px;
      padding: 13px 16px;
      font-size: 14px;
      color: #d6dbe6;
      line-height: 1.55;
    }

    /* Light Architectural Sections */
    .section-light {
      background:
        linear-gradient(135deg, rgba(243, 244, 246, 0.92), rgba(243, 244, 246, 0.80)),
        url('/assets/bg-light.jpg') center/cover no-repeat;
      color: var(--ink-dark);
      padding: 80px 0;
      border-bottom: 1px solid var(--hairline-light);
    }
    .section-dark {
      background: #1a1c22;
      color: var(--ink-light);
      padding: 80px 0;
      border-bottom: 1px solid var(--hairline-dark);
    }
    .sec-title {
      font-size: clamp(28px, 3.8vw, 40px);
      font-weight: 700;
      letter-spacing: -0.04em;
      line-height: 1.1;
      margin-bottom: 12px;
    }
    .sec-sub {
      font-size: 17px;
      max-width: 640px;
      margin-bottom: 36px;
    }
    .section-light .sec-sub { color: var(--ink-dark-muted); }
    .section-dark .sec-sub { color: var(--ink-light-muted); }

    .grid-3 {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 260px), 1fr));
      gap: 20px;
    }
    .grid-2 {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 300px), 1fr));
      gap: 20px;
    }
    .card-light {
      background: var(--bg-light-elev);
      border: 1px solid var(--hairline-light);
      border-radius: 22px;
      padding: 26px 28px;
      box-shadow: 0 12px 30px rgba(16, 18, 26, 0.05);
    }
    .card-dark {
      background: rgba(30, 33, 41, 0.85);
      border: 1px solid var(--hairline-dark);
      border-radius: 22px;
      padding: 26px 28px;
    }
    .step-badge {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 34px;
      height: 34px;
      border-radius: 10px;
      background: var(--accent);
      color: #f8f9fb;
      font-size: 15px;
      font-weight: 700;
      margin-bottom: 14px;
    }
    .card h3 {
      font-size: 19px;
      font-weight: 700;
      letter-spacing: -0.025em;
      margin-bottom: 8px;
    }
    .card-light p { font-size: 15px; color: var(--ink-dark-muted); }
    .card-dark p { font-size: 15px; color: var(--ink-light-muted); }

    .footer {
      background: #14161c;
      color: #8c93a6;
      padding: 40px 0;
      font-size: 14px;
    }
    .footer-inner {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
    }
    .footer-links {
      display: flex;
      gap: 20px;
      flex-wrap: wrap;
    }
    .footer-links a:hover { color: #f2f3f6; }

    @media (max-width: 640px) {
      .container { padding: 0 18px; }
      .nav-hide-sm { display: none; }
      .nav-inner { height: 60px; gap: 10px; }
      .nav-links { gap: 6px; }
      .nav-links .pill-btn { padding: 8px 14px; font-size: 13.5px; }
      .hero { padding: 48px 0 52px; }
      .kicker { font-size: 12.5px; padding: 6px 13px; margin-bottom: 18px; }
      .hero-ctas { flex-direction: column; align-items: stretch; gap: 10px; margin-bottom: 32px; }
      .hero-ctas .pill-btn { width: 100%; }
      .try-card { padding: 18px; border-radius: 20px; }
      .try-label { flex-direction: column; align-items: flex-start; gap: 4px; }
      .try-input { min-width: 0; width: 100%; }
      .try-form .pill-btn { width: 100%; }
      .section-light, .section-dark { padding: 52px 0; }
      .card-light, .card-dark { padding: 22px 20px; border-radius: 18px; }
    }
  </style>
</head>
<body>
  <header class="nav">
    <div class="container nav-inner">
      <a href="/" class="brand">
        <svg viewBox="0 0 256 256" width="30" height="30" aria-hidden="true">
          <path fill="#F4F5F8" fill-rule="evenodd" d="M44 24 H152 L212 84 V112 L152 172 H96 V200 L64 232 H44 Z M96 68 H136 L166 98 L136 128 H96 Z" />
          <polygon fill="#FF4F17" points="132,82 148,98 132,114 116,98" />
        </svg>
        <span>peepers</span>
      </a>
      <nav class="nav-links">
        <a href="https://github.com/mahdiebene/peepers" target="_blank" rel="noopener" class="pill-btn pill-text-dark nav-hide-sm">GitHub</a>
        <a href="/app?demo=1" class="pill-btn pill-text-dark nav-hide-sm">Live demo</a>
        <a href="/app?auth=login" class="pill-btn pill-ghost-dark">Sign in</a>
        <a href="/app?auth=signup" class="pill-btn pill-accent">Get started</a>
      </nav>
    </div>
  </header>

  <section class="hero">
    <div class="container">
      <div class="kicker"><span class="kicker-dot"></span> Free &amp; MIT Open Source · Purely potential customers</div>
      <h1>Find <span class="accent">paying customers</span> for your dev skills.</h1>
      <p class="hero-sub">
        Peepers discovers real buyers across 7 live sources, rejects W2 job boards and <code>[For Hire]</code> spam, audits prospect websites in real time, and drafts concrete outreach pitches you can send in one click.
      </p>
      <div class="hero-ctas">
        <a href="/app?auth=signup" class="pill-btn pill-btn-lg pill-accent">Create free account</a>
        <a href="/app?demo=1" class="pill-btn pill-btn-lg pill-light">Explore live demo</a>
        <a href="https://github.com/mahdiebene/peepers" target="_blank" rel="noopener" class="pill-btn pill-btn-lg pill-ghost-dark">Self-host on GitHub</a>
      </div>

      <div class="try-card">
        <div class="try-label">
          <span>Try the live website auditor right now — zero signup required</span>
          <span style="color:#ff6a3d;">Live HTTP · SSL · Mobile · Tech Stack</span>
        </div>
        <form id="landingAuditForm" class="try-form">
          <input
            id="landingUrlInput"
            class="try-input"
            type="text"
            placeholder="Enter any public website URL (e.g. info.cern.ch)"
            aria-label="Website URL to inspect"
            required
          />
          <button id="landingAuditBtn" type="submit" class="pill-btn pill-light">Inspect live</button>
        </form>
        <div id="landingAuditResult" class="try-result"></div>
      </div>
    </div>
  </section>

  <section class="section-light">
    <div class="container">
      <h2 class="sec-title">Strictly customers. Audited live. Ready to pitch.</h2>
      <p class="sec-sub">Built for freelance engineers, indie consultants, and small dev studios tired of noisy job boards and $150/mo lead databases.</p>
      <div class="grid-3">
        <div class="card card-light">
          <div class="step-badge">1</div>
          <h3>Pick your craft &amp; sources</h3>
          <p>Choose from 7 presets (Web Dev, E-Commerce, Mobile, AI Automation, SEO, Security/DevOps, SaaS MVP) and scan Exa AI, OpenStreetMap SMBs, Hacker News, Reddit, GitHub bounties, RSS, or target domains.</p>
        </div>
        <div class="card card-light">
          <div class="step-badge">2</div>
          <h3>Customer-Only Gate &amp; Audit</h3>
          <p>Automatically filters out W2 employment posts, recruiters, and developer self-promo. Audits live websites for missing HTTPS, mobile viewport, slow TTFB, legacy builders, and missing booking or checkout flows.</p>
        </div>
        <div class="card card-light">
          <div class="step-badge">3</div>
          <h3>Score, triage &amp; pitch</h3>
          <p>Ranks every buyer 0–100 against your stack, saves to your private workspace, extracts public contacts and budgets, and drafts a value-first message referencing the exact problem found.</p>
        </div>
      </div>
    </div>
  </section>

  <section class="section-dark">
    <div class="container">
      <h2 class="sec-title">Use hosted on peepers.tech or self-host for $0.</h2>
      <p class="sec-sub">Your workspace, your data. Sign in for persistent cloud storage with free daily Exa AI scans, or run the MIT open-source CLI locally anytime.</p>
      <div class="grid-2">
        <div class="card card-dark">
          <h3>Hosted Cloud (Free)</h3>
          <p style="margin-bottom:18px;">Private per-user workspace backed by Postgres + Row Level Security, rate-limited free Exa AI scans daily, unlimited free public sources, and instant CSV/JSON/Markdown exports.</p>
          <a href="/app?auth=signup" class="pill-btn pill-accent">Create free account</a>
        </div>
        <div class="card card-dark">
          <h3>Self-Hosted CLI &amp; Render</h3>
          <p style="margin-bottom:18px;">Zero native C++ builds via WASM SQLite, local Mini-CRM dashboard, scheduled Discord/Slack/Telegram webhooks, optional local Ollama/Gemini/Groq AI, and 1-click Render Blueprint.</p>
          <a href="https://render.com/deploy?repo=https://github.com/mahdiebene/peepers" target="_blank" rel="noopener" class="pill-btn pill-ghost-dark">Deploy to Render</a>
        </div>
      </div>
    </div>
  </section>

  <footer class="footer">
    <div class="container footer-inner">
      <span>Peepers · Built by Md. Mahdi Ebene Mahmud (@mahdiebene)</span>
      <div class="footer-links">
        <a href="/app?demo=1">Demo</a>
        <a href="/app?auth=login">Sign in</a>
        <a href="https://github.com/mahdiebene/peepers" target="_blank" rel="noopener">GitHub</a>
        <a href="https://render.com/deploy?repo=https://github.com/mahdiebene/peepers" target="_blank" rel="noopener">Deploy to Render</a>
      </div>
    </div>
  </footer>

  <script>
    function esc(s) {
      return String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
    }

    document.getElementById('landingAuditForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const input = document.getElementById('landingUrlInput');
      const btn = document.getElementById('landingAuditBtn');
      const box = document.getElementById('landingAuditResult');
      const url = input.value.trim();
      if (!url) return;

      btn.disabled = true;
      btn.textContent = 'Inspecting...';
      box.className = 'try-result visible';
      box.innerHTML = '<div style="font-size:14.5px;color:#b6bdcc;">Auditing live HTTP headers, SSL, mobile viewport, speed, and contacts...</div>';

      try {
        const res = await fetch('/api/audit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url, saveToDb: false })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Audit failed');

        const q = data.qualification || {};
        const audit = data.audit || {};
        const issues = (audit.issues || []).slice(0, 4);
        const chips = issues.length
          ? issues.map((i) => '<span class="try-chip ' + (i.severity === 'high' ? 'try-chip-hot' : '') + '">' + esc(i.label) + '</span>').join('')
          : '<span class="try-chip">Clean technical baseline</span>';

        box.innerHTML =
          '<div class="try-result-top">' +
            '<div class="try-score">' +
              '<span class="try-score-num">' + esc(q.score ?? 0) + '</span>' +
              '<span class="try-score-tier">' + esc(q.tier || 'audit') + '</span>' +
            '</div>' +
            '<div>' +
              '<div style="font-size:17px;font-weight:700;">' + esc(audit.finalUrl || url) + '</div>' +
              '<div style="font-size:13.5px;color:#b6bdcc;">' +
                (audit.reachable ? ('HTTP ' + audit.httpStatus + ' · ' + audit.responseTimeMs + 'ms · ' + (audit.isHttps ? 'HTTPS' : 'No HTTPS')) : esc(audit.error || 'Unreachable')) +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="try-chips">' + chips + '</div>' +
          (q.pitchDraft ? '<div class="try-pitch">' + esc(q.pitchDraft) + '</div>' : '') +
          '<div style="margin-top:14px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">' +
            '<span style="font-size:13px;color:#9ba3b8;">Want to save prospects &amp; scan 7 sources automatically?</span>' +
            '<a href="/app?auth=signup" class="pill-btn pill-accent" style="padding:8px 16px;font-size:13.5px;">Create free account</a>' +
          '</div>';
      } catch (err) {
        box.innerHTML = '<div style="font-size:14.5px;color:#ff8c66;">' + esc(err.message || 'Audit failed') + '</div>';
      } finally {
        btn.disabled = false;
        btn.textContent = 'Inspect live';
      }
    });
  </script>
</body>
</html>`;
}
