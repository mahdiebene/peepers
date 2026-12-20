import { BUSINESS_CATEGORIES } from './categories.js';

export function renderLandingHtml(): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Peepers — Find paying customers for your dev skills</title>
  <meta
    name="description"
    content="Find potential clients, check their websites, and draft personal outreach with an open-source toolkit for freelance developers."
  />
  <meta property="og:title" content="Peepers — Find paying customers for your dev skills" />
  <meta
    property="og:description"
    content="Find potential clients, check their websites, and draft personal outreach with an open-source toolkit for freelance developers."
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
      --accent-hover: #ff754a;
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
      color: #15171d;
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
      padding: clamp(52px, 7vw, 98px) 0;
      background:
        radial-gradient(circle at 80% 18%, rgba(255, 79, 23, 0.16), transparent 44%),
        linear-gradient(135deg, rgba(22, 24, 31, 0.90), rgba(22, 24, 31, 0.78)),
        url('/assets/bg-dark.jpg') center/cover no-repeat;
      border-bottom: 1px solid var(--hairline-dark);
    }
    .hero-grid {
      display: grid;
      grid-template-columns: minmax(0, 1.16fr) minmax(0, 1fr);
      align-items: center;
      gap: clamp(36px, 5vw, 72px);
    }
    .hero-copy h1 { text-wrap: balance; }
    .hero-copy .hero-ctas { margin: 0; }
    .try-card h2 { font-size: 25px; letter-spacing: -.04em; line-height: 1.2; }
    .try-card .try-label { margin: 8px 0 20px; font-weight: 400; font-size: 15px; }
    .try-card .try-input { min-width: 0; flex-basis: 155px; }
    .try-result { overflow-wrap: anywhere; }
    .try-pitch { white-space: pre-line; }
    .sample-head, .sample-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }
    .sample-head { color: var(--ink-light-muted); font-size: 13px; margin-bottom: 18px; }
    .sample-head a { text-decoration: underline; text-underline-offset: 3px; color: var(--ink-light); }
    .sample-row { justify-content: flex-start; }
    .sample-row p { font-size: 13px; color: var(--ink-light-muted); }
    .sample-row strong { font-size: 17px; letter-spacing: -.025em; }
    .sample-row + .try-chips { margin-top: 16px; margin-bottom: 0; }

    .pill-btn:disabled { opacity: .7; cursor: wait; }
    :focus-visible { outline: 2px solid #ff855e; outline-offset: 4px; }
    @media (max-width: 900px) {
      .hero-grid { grid-template-columns: minmax(0, 1fr); max-width: 730px; }
    }
    @media (prefers-reduced-motion: reduce) {
      html { scroll-behavior: auto; }
      * { transition: none !important; }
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
      font-size: clamp(42px, 5.6vw, 68px);
      font-weight: 700;
      letter-spacing: -0.045em;
      line-height: 1.05;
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
      color: #b52d00;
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

    .grid-2 {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 300px), 1fr));
      gap: 20px;
    }
    .card-dark {
      background: rgba(30, 33, 41, 0.85);
      border: 1px solid var(--hairline-dark);
      border-radius: 22px;
      padding: 26px 28px;
    }
    .card h3 {
      font-size: 19px;
      font-weight: 700;
      letter-spacing: -0.025em;
      margin-bottom: 8px;
    }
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
      .nav-inner { height: 60px; gap: 6px; }
      .brand { font-size: 18px; gap: 4px; }
      .brand svg { width: 24px; }
      .nav-links { gap: 6px; }
      .nav-links .pill-btn { padding: 8px 14px; font-size: 13.5px; }
      .nav-links .pill-ghost-dark { padding-inline: 8px; background: transparent; }
      .hero { padding: 48px 0 52px; }
      .kicker { font-size: 12.5px; padding: 6px 13px; margin-bottom: 18px; }
      .hero-ctas { flex-direction: column; align-items: stretch; gap: 10px; margin-bottom: 32px; }
      .hero-ctas .pill-btn { width: 100%; }
      .try-card { padding: 18px; border-radius: 20px; }
      .try-label { flex-direction: column; align-items: flex-start; gap: 4px; }
      .try-card .try-input { width: 100%; flex-basis: 100%; font-size: 16px; }
      .try-form .pill-btn { width: 100%; }
      .section-light, .section-dark { padding: 52px 0; }
      .card-dark { padding: 22px 20px; border-radius: 18px; }
    }
    /* The two tools share one working surface and retain independent inputs. */
    [hidden] { display: none !important; }
    .hero-sub { color: #d1d6e0; max-width: 45ch; line-height: 1.55; font-size: clamp(17px,1.5vw,19px); }
    .hero-grid { gap: clamp(34px,4vw,56px); }
    .hero h1 { letter-spacing: -.052em; line-height: 1.04; }
    .hero-copy .kicker { background: none; padding: 0; color: #d1d6e0; gap: 11px; }
    .kicker-dot { box-shadow: 0 0 0 5px rgba(255,79,23,.14); margin-left: 5px; }
    .try-card {
      background: linear-gradient(120deg,rgba(43,46,57,.96),rgba(24,26,34,.95));
      border-color: rgba(255,255,255,.17);
      box-shadow: 0 30px 65px #090b1266, inset 0 1px #ffffff0d;
      min-width: 0;
    }
    .tool-tabs { background: #11131a99; padding: 4px; border-radius: 15px; display: flex; position: relative; margin-bottom: 22px; }
    .tool-tabs::before {
      content: ""; position: absolute; inset: 4px auto 4px 4px; width: calc(50% - 4px);
      background: #424652; border-radius: 11px; box-shadow: 0 2px 6px #0002, inset 0 1px #ffffff14;
      transition: transform .32s cubic-bezier(.2,.85,.25,1);
    }
    .tool-tabs:has(button:last-child[aria-pressed="true"])::before { transform: translateX(100%); }
    .tool-tabs button {
      position: relative; background: transparent; border: 0; border-radius: 10px; color: #bdc3d1; flex: 1;
      font: 600 14px var(--font-sans); display: flex; align-items: center; justify-content: center;
      gap: 8px; cursor: pointer; min-height: 42px; transition: color .2s;
    }
    .tool-tabs button[aria-pressed="true"], .tool-tabs button:hover { color: white; }
    .tool-tabs svg, .pill-btn svg { width: 18px; height: 18px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
    .tool-tabs button[aria-pressed="true"] svg { color: #ff855e; }
    .tool-panel { min-height: 295px; }
    .tool-panel .try-label { font-size: 14px; line-height: 1.55; color: #c6ccda; }
    .try-input { border: 1px solid #ffffff14; transition: background .18s,box-shadow .18s; }
    .try-input:focus { box-shadow: 0 0 0 4px #ff4f1722; }
    .try-input::placeholder { color: #b8bfce; }
    .tool-panel form:has(button:disabled) { position: relative; }
    .tool-panel form:has(button:disabled)::after { content: ""; position: absolute; bottom: -19px; left: 0; height: 2px; width: 35%; background: var(--accent); animation: inspect 1.2s ease-in-out infinite alternate; }
    #homeLocal { display: grid; gap: 12px; }
    #homeLocal label { display: grid; gap: 6px; font-size: 13px; color: #d1d6e0; }
    #homeLocal input, #homeLocal select { min-width: 0; width: 100%; border-radius: 13px; padding: 12px 14px; font-size: 16px; color-scheme: dark; }
    #homeLocal option { color: #f2f3f6; background: #282b36; }
    @supports (appearance: base-select) {
      #homeLocal select, #homeLocal select::picker(select) { appearance: base-select; }
      #homeLocal select::picker(select) { max-height: 40dvh; padding: 6px; margin-block: 5px; background: #282b36;
        border: 1px solid #ffffff30; border-radius: 15px; box-shadow: 0 12px 36px #10121655; scrollbar-width: thin; }
      #homeLocal select:open::picker(select) { animation: revealTool .2s ease-out; }
      #homeLocal option { padding: 10px 12px; font: 500 14px var(--font-sans); border-radius: 10px; }
      #homeLocal option:is(:hover,:checked,:focus) { background: #424652; }
      #homeLocal option::checkmark { order: 1; margin-left: auto; color: #ff855e; }
    }
    #homeLocal select, #homeLocal option { cursor: pointer; }
    #homeLocal button { min-height: 45px; margin-top: 3px; }
    .try-score { position: relative; border-radius: 50%; width: 60px; height: 60px; background: #171920; color: white; }
    .try-score-tier { color: #ff976e; text-transform: none; font-size: 11px; font-weight: 600; }
    .try-score svg { position: absolute; inset: 0; width: 100%; height: 100%; transform: rotate(-90deg); }
    .try-score circle { stroke: #ff6836; stroke-width: 3; fill: none; stroke-linecap: round; stroke-dasharray: 92 100; }
    .try-score circle:first-child { stroke: #414450; stroke-dasharray: none; }
    .try-chip { border-radius: 8px; padding-inline: 10px; }
    .pill-btn { transition: background .2s, color .2s, transform .2s, box-shadow .2s; }
    .pill-btn svg { transition: transform .22s; }
    .pill-btn:hover svg { transform: translateX(3px); }
    .pill-accent:hover { box-shadow: 0 6px 24px #ff4f172b; }
    .pill-btn:active { transform: scale(.965); }
    .guide { display: grid; grid-template-columns: 1fr 1.2fr; gap: clamp(20px,6vw,84px); align-items: center; }
    .guide-steps { display: grid; }
    .guide-steps button { display: flex; align-items: baseline; gap: 16px; width: 100%; border: none; border-top: 1px solid #16181f24;
      color: #484e5e; text-align: left; background: none; font: 600 clamp(18px,2vw,22px) var(--font-sans); letter-spacing: -.035em; cursor: pointer; padding: 20px 0; }
    .guide-steps button::after { content: '+'; margin-left: auto; }
    .guide-steps button[aria-pressed=true]::after { content: '\\2212'; }
    .guide-steps button[aria-pressed=true], .guide-steps button:hover { color: #16181f; }
    .guide-steps b { flex-shrink: 0; background: #16181f12; border-radius: 50%; width: 32px; line-height: 32px; font-size: 15px; text-align: center; transition: background .25s; }
    .guide-steps [aria-pressed=true] b { background: var(--accent); }
    .guide-step { min-height: 254px; padding: clamp(22px,3vw,34px); border-radius: 22px; box-shadow: 0 14px 48px #15171d0d; border: 1px solid #ffffffa3;
      background: var(--bg-light-elev); display: flex; flex-direction: column; justify-content: center; gap: 18px; }
    .guide-step p { color: #404759; font-size: 16px; line-height: 1.6; }
    .guide-step strong { font-size: 19px; letter-spacing: -.03em; }
    .guide-step a { align-self: start; }
    .guide-step blockquote { padding-left: 16px; border-left: 3px solid var(--accent); line-height: 1.6; }
    .guide-step .try-score { float: left; margin-right: 15px; }
    .grid-2 .card { display: flex; flex-direction: column; align-items: flex-start; background: #22252d; }
    .grid-2 .pill-btn { margin-top: auto; }
    .card-dark p { line-height: 1.65; }
    .footer { color: #b6bdcc; }
    @keyframes inspect { to { transform: translateX(185%); } }
    @keyframes drawScore { from { stroke-dasharray: 0 100; } }
    @keyframes revealTool { from { opacity: 0; transform: translateY(7px); } }
    @media (prefers-reduced-motion: no-preference) {
      .try-card { animation: revealTool .45s .08s both; }
      .try-score circle:last-child { animation: drawScore .9s .18s both cubic-bezier(.22,.7,.3,1); }
      .guide-step, .tool-panel { animation: revealTool .28s ease-out; }
    }
    @media (max-width: 900px) {
      .hero { padding-block: 48px; }
      .guide { grid-template-columns: 1fr; }
      .guide-steps { grid-template-columns: repeat(3,1fr); gap: 8px; }
      .guide-steps button { flex-direction: column; gap: 8px; font-size: 16px; padding: 12px 2px; }
      .guide-steps button::after { display: none; }
      .guide-steps [aria-pressed=true] { border-color: var(--accent); }
    }
    @media (max-width: 640px) {
      .hero { padding-block: 36px 44px; }
      .hero h1 { font-size: clamp(34px,10.4vw,52px); }
      .hero-sub { margin-bottom: 22px; font-size: 16px; }
      .hero-ctas { flex-direction: row; }
      .hero-ctas .pill-btn { flex: 1; padding: 12px 10px; font-size: 14px; width: auto; }
      .tool-panel { min-height: auto; }
      .tool-tabs button { gap: 5px; font-size: 13px; }
      .try-form { flex-wrap: nowrap; gap: 7px; }
      .try-form .try-input { padding-inline: 14px; }
      .try-form .pill-btn { width: auto; padding-inline: 15px; }
      .try-card h2 { font-size: 22px; }
      .guide-steps button { font-size: 15px; }
      .guide-step { min-height: 0; }
    }
    @media (prefers-reduced-motion: reduce) { *, *::before, *::after { animation: none !important; transition: none !important; } }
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

  <main>
  <section class="hero">
    <div class="container hero-grid">
      <div class="hero-copy">
        <div class="kicker"><span class="kicker-dot"></span> Free and open source</div>
        <h1>Find clients who <span class="accent">need your skills.</span></h1>
        <p class="hero-sub">Find local businesses, see what their websites need, and start a conversation with a pitch you can edit.</p>
        <div class="hero-ctas">
          <a href="/app?auth=signup" class="pill-btn pill-btn-lg pill-accent">Create free account</a>
          <a href="/app?demo=1" class="pill-btn pill-btn-lg pill-ghost-dark">Explore live demo</a>
        </div>
      </div>

      <div class="try-card">
        <div class="tool-tabs" role="group" aria-label="Try Peepers">
          <button type="button" aria-pressed="true" aria-controls="auditTool">
            <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 9h18M7 6.5h.5M9 14l2 2 4-4"/></svg>Website check
          </button>
          <button type="button" aria-pressed="false" aria-controls="localTool">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="2.6"/></svg>Find local
          </button>
        </div>
        <div id="auditTool" class="tool-panel">
        <h2>Check a website</h2>
        <p class="try-label">See what you could improve. No account needed.</p>
        <form id="landingAuditForm" class="try-form">
          <input
            id="landingUrlInput"
            class="try-input"
            type="text"
            inputmode="url" autocomplete="url" autocapitalize="none" spellcheck="false" placeholder="example.com"
            aria-label="Website URL to inspect"
            required
          />
          <button id="landingAuditBtn" type="submit" class="pill-btn pill-light">Inspect</button>
        </form>
        <div id="sampleResult" class="try-result visible">
          <div class="sample-head">
            <span>Sample opportunity</span>
            <a href="/app?demo=1">View in demo</a>
          </div>
          <div class="sample-row">
            <div class="try-score" aria-label="Opportunity score 92 out of 100">
              <svg viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="28"/><circle cx="30" cy="30" r="28" pathLength="100"/></svg>
              <span class="try-score-num">92</span><span class="try-score-tier">Hot</span>
            </div>
            <div><strong>Northside Dental Studio</strong><p>Austin, TX</p></div>
          </div>
          <div class="try-chips">
            <span class="try-chip try-chip-hot">Missing mobile viewport</span>
            <span class="try-chip">No online booking detected</span>
          </div>
        </div>
        <div id="landingAuditResult" class="try-result" role="status" aria-live="polite"></div>
        </div>
        <div id="localTool" class="tool-panel" hidden>
          <h2>Search an area</h2>
          <p class="try-label">See businesses that match the local address or sit inside the mapped boundary.</p>
          <form id="homeLocal" action="/app" method="get">
            <label>Location<input name="location" class="try-input" placeholder="Neighborhood, city, country" required maxlength="160" /></label>
            <label>Business type<select class="try-input" name="category">${BUSINESS_CATEGORIES.map(c => '<option value="' + c.id + '"' + (c.id === 'restaurant' ? ' selected' : '') + '>' + c.label + '</option>').join('')}</select></label>
            <button class="pill-btn pill-accent" type="submit">Find businesses <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16m-6-6 6 6-6 6"/></svg></button>
          </form>
        </div>
      </div>
    </div>
  </section>

  <section class="section-light">
    <div class="container">
      <h2 class="sec-title">From first search to first message</h2>
      <p class="sec-sub">Follow a sample lead through Peepers.</p>
      <div class="guide">
        <div class="guide-steps" role="group" aria-label="Walkthrough">
          <button type="button" aria-pressed="true" aria-controls="guideSearch"><b>1</b>Choose a market</button>
          <button type="button" aria-pressed="false" aria-controls="guideReview"><b>2</b>Review the match</button>
          <button type="button" aria-pressed="false" aria-controls="guidePitch"><b>3</b>Make it personal</button>
        </div>
        <div aria-live="polite">
          <div id="guideSearch" class="guide-step">
            <strong>Dentists in Austin, Texas</strong>
            <p>Choose what you build, then pick a location and business type. You can also run a separate search for project requests on Reddit or Hacker News.</p>
            <a class="pill-btn pill-dark" href="/app?finder=1">Try local search</a>
          </div>
          <div id="guideReview" class="guide-step" hidden>
            <div><div class="try-score"><span class="try-score-num">92</span><span class="try-score-tier">Hot</span></div>
              <strong>Northside Dental Studio</strong><p>Austin, Texas</p></div>
            <p>The site has no mobile viewport setting, and the scan found no booking link. Check the site to see how a patient would request an appointment.</p>
            <a class="pill-btn pill-dark" href="/app?demo=1">View sample lead</a>
          </div>
          <div id="guidePitch" class="guide-step" hidden>
            <strong>Draft for Northside Dental Studio</strong>
            <blockquote>Hi Northside team, I had trouble finding a way to book an appointment on my phone. Would a quick mockup of a mobile booking form be useful?</blockquote>
            <a class="pill-btn pill-dark" href="/app?demo=1">Edit a sample pitch</a>
          </div>
        </div>
      </div>
    </div>
  </section>

  <section class="section-dark">
    <div class="container">
      <h2 class="sec-title">Choose where your leads live</h2>
      <p class="sec-sub">Use the hosted dashboard or run Peepers on your own computer.</p>
      <div class="grid-2">
        <div class="card card-dark">
          <h3>Use Peepers online</h3>
          <p style="margin-bottom:18px;">Save leads in a private workspace, use your daily Exa search allowance, and export your records as CSV, JSON or Markdown.</p>
          <a href="/app?auth=signup" class="pill-btn pill-accent">Create free account</a>
        </div>
        <div class="card card-dark">
          <h3>Run it yourself</h3>
          <p style="margin-bottom:18px;">Use the CLI and local dashboard with SQLite. Schedule scans, get alerts in Discord, Slack or Telegram, and refine pitches with Ollama.</p>
          <a href="https://render.com/deploy?repo=https://github.com/mahdiebene/peepers" target="_blank" rel="noopener" class="pill-btn pill-ghost-dark">Deploy to Render</a>
        </div>
      </div>
    </div>
  </section>

  </main>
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
    for (const group of document.querySelectorAll('.tool-tabs, .guide-steps')) {
      const buttons = group.querySelectorAll('button');
      for (const button of buttons) button.addEventListener('click', () => {
        for (const option of buttons) {
          option.setAttribute('aria-pressed', String(button === option));
          document.getElementById(option.getAttribute('aria-controls')).hidden = button !== option;
        }
      });
    }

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
      document.getElementById('sampleResult').classList.remove('visible');
      box.className = 'try-result visible';
      box.innerHTML = '<div style="font-size:14.5px;color:#b6bdcc;">Checking the website and looking for opportunities...</div>';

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
        if (!audit.reachable) {
          throw new Error(audit.error || 'This page could not be verified. No website score.');
        }
        const issues = (audit.issues || []).slice(0, 4);
        const chips = issues.length
          ? issues.map((i) => '<span class="try-chip ' + (i.severity === 'high' ? 'try-chip-hot' : '') + '">' + esc(i.label) + '</span>').join('')
          : '<span class="try-chip">No major issues detected</span>';

        box.innerHTML =
          '<div class="try-result-top">' +
            '<div class="try-score">' +
              '<span class="try-score-num">' + esc(q.score ?? 0) + '</span>' +
              '<span class="try-score-tier">' + esc(q.tier || 'audit') + '</span>' +
            '</div>' +
            '<div>' +
              '<div style="font-size:17px;font-weight:700;">' + esc(audit.finalUrl || url) + '</div>' +
              '<div style="font-size:13.5px;color:#b6bdcc;">' +
                'HTTP ' + esc(audit.httpStatus) + ' &middot; ' + esc(audit.responseTimeMs) + ' ms &middot; ' + (audit.isHttps ? 'HTTPS' : 'No HTTPS') +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="try-chips">' + chips + '</div>' +
          (q.pitchDraft ? '<div class="try-pitch">' + esc(q.pitchDraft) + '</div>' : '') +
          '<div style="margin-top:14px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">' +
            '<span style="font-size:13px;color:#9ba3b8;">Save prospects and track your outreach.</span>' +
            '<a href="/app?auth=signup" class="pill-btn pill-accent" style="padding:8px 16px;font-size:13.5px;">Create free account</a>' +
          '</div>';
      } catch (err) {
        box.innerHTML = '<div style="font-size:14.5px;color:#ff8c66;">' + esc(err.message || 'Audit failed') + '</div>';
      } finally {
        btn.disabled = false;
        btn.textContent = 'Inspect';
      }
    });
  </script>
</body>
</html>`;
}
