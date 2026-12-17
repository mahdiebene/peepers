import { BUSINESS_CATEGORIES } from './categories.js';

export function renderDashboardHtml(): string {
  return `<!DOCTYPE html>
<html lang="en" data-theme="light">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Peepers — Find paying customers for your dev skills</title>
  <meta
    name="description"
    content="Free, open-source customer discovery and live website opportunity auditor for developers. Purely potential customers, zero job boards."
  />
  <meta property="og:title" content="Peepers — Customer discovery for developers" />
  <meta
    property="og:description"
    content="Free, open-source customer discovery and live website opportunity auditor for developers. Purely potential customers, zero job boards."
  />
  <meta property="og:type" content="website" />
  <meta property="og:url" content="https://peepers.tech" />
  <link rel="canonical" href="https://peepers.tech" />
  <link rel="icon" type="image/svg+xml" href="/assets/peepers-icon.svg" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link
    href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@500;600&display=swap"
    rel="stylesheet"
  />
  <style>
    :root {
      --bg-image: url('/assets/bg-light.jpg');
      --surface-bg: #f3f4f6;
      --surface-glass: rgba(245, 246, 248, 0.80);
      --surface-glass-strong: rgba(246, 247, 249, 0.88);
      --surface-side: rgba(238, 240, 244, 0.78);
      --surface-elevated: rgba(248, 249, 251, 0.96);
      --fill: rgba(224, 227, 234, 0.82);
      --fill-hover: rgba(212, 216, 226, 0.95);
      --fill-selected: rgba(22, 24, 31, 0.08);
      --hairline: rgba(22, 24, 31, 0.09);
      --ink-primary: #16181f;
      --ink-secondary: #3f4452;
      --ink-muted: #666d80;
      --accent: #ff4f17;
      --btn-primary-bg: #16181f;
      --btn-primary-hover: #292d3a;
      --btn-primary-ink: #f5f6f8;
      --focus-ring: rgba(255, 79, 23, 0.36);
      --score-hot-bg: #1c1f28;
      --score-hot-ink: #f5f6f8;
      --score-warm-bg: rgba(22, 24, 31, 0.09);
      --score-warm-ink: #16181f;
      --score-cold-bg: rgba(22, 24, 31, 0.05);
      --score-cold-ink: #666d80;
      --signal-hot-text: #ff4f17;
      --signal-ok-text: #16181f;
      --backdrop: rgba(18, 20, 28, 0.46);
      --shadow-float: 0 22px 54px rgba(16, 18, 26, 0.18);
      --font-sans: "Inter", -apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", sans-serif;
      --font-mono: "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    }

    [data-theme="dark"] {
      --bg-image: url('/assets/bg-dark.jpg');
      --surface-bg: #1a1c22;
      --surface-glass: rgba(24, 26, 33, 0.82);
      --surface-glass-strong: rgba(26, 28, 36, 0.90);
      --surface-side: rgba(20, 22, 28, 0.80);
      --surface-elevated: rgba(30, 33, 41, 0.96);
      --fill: rgba(46, 49, 60, 0.85);
      --fill-hover: rgba(58, 62, 76, 0.96);
      --fill-selected: rgba(242, 243, 246, 0.10);
      --hairline: rgba(242, 244, 248, 0.09);
      --ink-primary: #f2f3f6;
      --ink-secondary: #c0c4d0;
      --ink-muted: #8b91a3;
      --accent: #ff5d29;
      --btn-primary-bg: #f0f1f5;
      --btn-primary-hover: #dfe2ea;
      --btn-primary-ink: #16181f;
      --focus-ring: rgba(255, 93, 41, 0.44);
      --score-hot-bg: #f0f1f5;
      --score-hot-ink: #16181f;
      --score-warm-bg: rgba(242, 243, 246, 0.11);
      --score-warm-ink: #f2f3f6;
      --score-cold-bg: rgba(242, 243, 246, 0.06);
      --score-cold-ink: #8b91a3;
      --signal-hot-text: #ff5d29;
      --signal-ok-text: #f2f3f6;
      --backdrop: rgba(10, 11, 16, 0.70);
      --shadow-float: 0 26px 64px rgba(6, 7, 12, 0.56);
    }

    *, *::before, *::after { box-sizing: border-box; }

    html, body {
      margin: 0;
      padding: 0;
      max-width: 100%;
      overflow-x: clip;
      background: var(--surface-bg);
      color: var(--ink-primary);
      font-family: var(--font-sans);
      font-size: 16px;
      line-height: 1.5;
      letter-spacing: -0.015em;
      font-feature-settings: "cv02", "cv03", "cv04", "cv11";
      -webkit-font-smoothing: antialiased;
      text-rendering: optimizeLegibility;
    }

    a {
      color: var(--ink-primary);
      text-decoration: underline;
      text-underline-offset: 3px;
      text-decoration-color: var(--ink-muted);
    }
    a:hover { text-decoration-color: var(--ink-primary); }

    :focus-visible {
      outline: 2px solid var(--focus-ring);
      outline-offset: 2px;
    }

    /* Full-Viewport Shell with Studio Background Imagery */
    .shell {
      display: flex;
      flex-direction: column;
      height: 100vh;
      overflow: hidden;
      background-color: var(--surface-bg);
      background-image: var(--bg-image);
      background-size: cover;
      background-position: center;
      background-repeat: no-repeat;
    }

    /* Header */
    .topbar {
      position: relative;
      z-index: 40;
      background: var(--surface-glass-strong);
      backdrop-filter: blur(18px) saturate(145%);
      -webkit-backdrop-filter: blur(18px) saturate(145%);
      border-bottom: 1px solid var(--hairline);
      padding: 14px 28px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      flex-wrap: wrap;
      flex-shrink: 0;
    }

    .brand-mark {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      color: var(--ink-primary);
      text-decoration: none;
    }
    .brand-mark:hover { text-decoration: none; }

    .brand-wordmark {
      font-size: 22px;
      font-weight: 700;
      letter-spacing: -0.045em;
      line-height: 1;
    }

    .topbar-actions {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }

    .is-hidden { display: none !important; }

    /* Buttons */
    .btn {
      font-family: var(--font-sans);
      font-size: 15px;
      font-weight: 600;
      letter-spacing: -0.018em;
      padding: 10px 20px;
      border-radius: 9999px;
      border: none;
      background: var(--fill);
      color: var(--ink-primary);
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      line-height: 1.2;
      text-decoration: none;
      transition: background-color 0.14s ease, color 0.14s ease, opacity 0.14s ease;
    }
    .btn:hover:not(:disabled) {
      background: var(--fill-hover);
      text-decoration: none;
    }
    .btn:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }

    .btn-primary {
      background: var(--btn-primary-bg);
      color: var(--btn-primary-ink);
    }
    .btn-primary:hover:not(:disabled) {
      background: var(--btn-primary-hover);
      color: var(--btn-primary-ink);
    }

    .btn-ghost {
      background: transparent;
      color: var(--ink-secondary);
      padding: 10px 16px;
    }
    .btn-ghost:hover:not(:disabled) {
      background: var(--fill);
      color: var(--ink-primary);
    }

    .btn-danger-ghost {
      background: transparent;
      color: var(--ink-muted);
      padding: 8px 14px;
    }
    .btn-danger-ghost:hover:not(:disabled) {
      background: var(--fill);
      color: var(--accent);
    }

    .btn-sm {
      padding: 8px 16px;
      font-size: 14px;
    }

    /* Export Dropdown */
    .export-menu { position: relative; }
    .export-menu summary { list-style: none; }
    .export-menu summary::-webkit-details-marker { display: none; }
    .export-popover {
      position: absolute;
      right: 0;
      top: calc(100% + 8px);
      min-width: 215px;
      background: var(--surface-elevated);
      backdrop-filter: blur(22px) saturate(160%);
      -webkit-backdrop-filter: blur(22px) saturate(160%);
      border: 1px solid var(--hairline);
      border-radius: 18px;
      padding: 6px;
      box-shadow: var(--shadow-float);
      z-index: 50;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .export-popover a, .export-popover button {
      padding: 9px 14px;
      border-radius: 11px;
      font-size: 14.5px;
      font-weight: 500;
      color: var(--ink-primary);
      text-decoration: none;
      display: block;
      width: 100%;
      text-align: left;
      background: transparent;
      border: none;
      cursor: pointer;
      font-family: var(--font-sans);
    }
    .export-popover a:hover, .export-popover button:hover {
      background: var(--fill);
      text-decoration: none;
    }
    .export-popover button.is-danger {
      color: var(--accent);
    }
    .export-popover button.is-danger:hover {
      background: var(--fill);
      color: var(--accent);
    }

    /* Utility Bar: Inline Counters + Borderless Pill Inspector */
    .ribbon {
      position: relative;
      z-index: 10;
      background: var(--surface-glass);
      backdrop-filter: blur(16px) saturate(140%);
      -webkit-backdrop-filter: blur(16px) saturate(140%);
      border-bottom: 1px solid var(--hairline);
      padding: 12px 28px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 20px;
      flex-wrap: wrap;
      flex-shrink: 0;
    }

    .metrics-strip {
      display: flex;
      align-items: baseline;
      gap: 24px;
      flex-wrap: wrap;
    }

    .metric-item {
      display: inline-flex;
      align-items: baseline;
      gap: 6px;
    }
    .metric-num {
      font-family: var(--font-sans);
      font-size: 18px;
      font-weight: 700;
      letter-spacing: -0.03em;
      font-variant-numeric: tabular-nums;
      color: var(--ink-primary);
    }
    .metric-num-hot { color: var(--accent); }
    .metric-num-warm { color: var(--ink-primary); }
    .metric-num-ok { color: var(--ink-primary); }
    .metric-label {
      font-size: 15px;
      font-weight: 500;
      color: var(--ink-muted);
    }

    .quick-audit {
      display: flex;
      align-items: center;
      gap: 8px;
      flex: 1;
      flex-wrap: wrap;
      max-width: 600px;
      min-width: 0;
    }

    /* Borderless Smooth Inputs & Selects */
    .field-input, .field-select, .field-textarea {
      font-family: var(--font-sans);
      font-size: 15px;
      font-weight: 500;
      letter-spacing: -0.014em;
      background: var(--fill);
      color: var(--ink-primary);
      border: none;
      border-radius: 9999px;
      padding: 10px 18px;
      line-height: 1.35;
      transition: background-color 0.14s ease;
    }
    .field-input:hover, .field-select:hover, .field-textarea:hover {
      background: var(--fill-hover);
    }
    .field-input:focus, .field-select:focus, .field-textarea:focus {
      background: var(--fill-hover);
      outline: 2px solid var(--focus-ring);
      outline-offset: 1px;
    }
    .field-input::placeholder, .field-textarea::placeholder {
      color: var(--ink-muted);
      font-weight: 400;
    }
    .field-textarea {
      border-radius: 16px;
      font-weight: 400;
    }
    .quick-audit .field-input {
      flex: 1;
      min-width: 180px;
    }

    /* Custom Frosted Dropdown (replaces native OS select) */
    .cselect {
      position: relative;
      display: inline-flex;
      flex-shrink: 0;
    }
    .cselect-trigger {
      font-family: var(--font-sans);
      font-size: 15px;
      font-weight: 500;
      letter-spacing: -0.014em;
      background: var(--fill);
      color: var(--ink-primary);
      border: none;
      border-radius: 9999px;
      padding: 10px 14px 10px 18px;
      line-height: 1.35;
      display: inline-flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      cursor: pointer;
      white-space: nowrap;
      transition: background-color 0.14s ease, color 0.14s ease;
    }
    .cselect-trigger:hover,
    .cselect.is-open .cselect-trigger {
      background: var(--fill-hover);
    }
    .cselect-trigger:focus-visible {
      outline: 2px solid var(--focus-ring);
      outline-offset: 2px;
    }
    .cselect-chevron {
      width: 14px;
      height: 14px;
      color: var(--ink-muted);
      flex-shrink: 0;
      transition: transform 0.18s cubic-bezier(0.2, 0.8, 0.2, 1), color 0.14s ease;
    }
    .cselect.is-open .cselect-chevron {
      transform: rotate(180deg);
      color: var(--ink-primary);
    }
    .cselect-sm .cselect-trigger {
      padding: 8px 12px 8px 16px;
      font-size: 14px;
      font-weight: 600;
      gap: 8px;
    }
    .cselect-menu {
      position: absolute;
      left: 0;
      top: calc(100% + 8px);
      min-width: 204px;
      max-height: min(440px, calc(100vh - 150px));
      overflow-y: auto;
      scrollbar-width: thin;
      scrollbar-color: var(--fill-hover) transparent;
      background: var(--surface-elevated);
      backdrop-filter: blur(22px) saturate(160%);
      -webkit-backdrop-filter: blur(22px) saturate(160%);
      border: 1px solid var(--hairline);
      border-radius: 18px;
      padding: 6px;
      box-shadow: var(--shadow-float);
      z-index: 60;
      display: flex;
      flex-direction: column;
      gap: 2px;
      opacity: 0;
      transform: translateY(-6px) scale(0.97);
      transform-origin: top center;
      pointer-events: none;
      transition: opacity 0.14s ease, transform 0.16s cubic-bezier(0.2, 0.8, 0.2, 1);
    }
    .cselect-menu::-webkit-scrollbar {
      width: 6px;
    }
    .cselect-menu::-webkit-scrollbar-track {
      background: transparent;
    }
    .cselect-menu::-webkit-scrollbar-thumb {
      background: var(--fill-hover);
      border-radius: 9999px;
    }
    .cselect-align-right .cselect-menu {
      left: auto;
      right: 0;
    }
    .cselect-sm .cselect-menu {
      min-width: 158px;
    }
    .cselect.is-open .cselect-menu {
      opacity: 1;
      transform: translateY(0) scale(1);
      pointer-events: auto;
    }
    .cselect-option {
      width: 100%;
      border: none;
      background: transparent;
      color: var(--ink-primary);
      font-family: var(--font-sans);
      font-size: 14.5px;
      font-weight: 500;
      letter-spacing: -0.014em;
      padding: 8px 12px;
      border-radius: 11px;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      text-align: left;
      transition: background-color 0.12s ease, color 0.12s ease;
    }
    .cselect-option:hover,
    .cselect-option:focus-visible {
      background: var(--fill);
      outline: none;
    }
    .cselect-option.is-selected {
      background: var(--fill-selected);
      font-weight: 600;
      color: var(--ink-primary);
    }
    .cselect-option.is-selected:hover {
      background: var(--fill);
    }
    .cselect-check {
      width: 15px;
      height: 15px;
      color: var(--accent);
      flex-shrink: 0;
      opacity: 0;
      transform: scale(0.8);
      transition: opacity 0.12s ease, transform 0.14s ease;
    }
    .cselect-option.is-selected .cselect-check {
      opacity: 1;
      transform: scale(1);
    }
    .cselect-sep {
      height: 1px;
      background: var(--hairline);
      margin: 4px 8px;
      flex-shrink: 0;
    }

    /* Status Notice */
    .notice-bar {
      display: none;
      background: var(--fill);
      color: var(--ink-primary);
      padding: 10px 28px;
      font-size: 14.5px;
      font-weight: 500;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-shrink: 0;
    }
    .notice-bar.visible { display: flex; }
    .notice-bar.is-error {
      background: var(--score-hot-bg);
      color: var(--score-hot-ink);
    }

    /* Adaptive Workbench */
    .workbench {
      display: grid;
      grid-template-columns: minmax(310px, 34%) minmax(0, 66%);
      flex: 1;
      min-height: 0;
      overflow: hidden;
    }
    .workbench.is-empty {
      grid-template-columns: 1fr;
    }
    .workbench.is-empty .ledger-pane {
      display: none;
    }

    /* Left Pane: Prospect List */
    .ledger-pane {
      background: var(--surface-side);
      backdrop-filter: blur(18px) saturate(140%);
      -webkit-backdrop-filter: blur(18px) saturate(140%);
      border-right: 1px solid var(--hairline);
      display: flex;
      flex-direction: column;
      min-width: 0;
      min-height: 0;
      overflow: hidden;
    }

    .ledger-controls {
      padding: 14px 14px 10px;
      display: flex;
      flex-direction: column;
      gap: 10px;
      flex-shrink: 0;
    }
    .ledger-controls .field-input { width: 100%; }
    .lead-filters {
      display: grid;
      grid-template-columns: 1fr 1.2fr 1.2fr;
      gap: 6px;
    }
    .lead-filters select {
      min-width: 0;
      padding: 8px 4px;
      border: 1px solid var(--hairline);
      border-radius: 9px;
      background: var(--surface-elevated);
      color: var(--ink-secondary);
      font: 550 13px var(--font-sans);
      cursor: pointer;
      text-overflow: ellipsis;
    }
    [data-theme="dark"] .lead-filters { color-scheme: dark; }
    .lead-filters select.filtered { border-color: var(--accent); color: var(--ink-primary); }
    .page-controls {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 10px 14px;
      border-top: 1px solid var(--hairline);
      font-size: 13px;
      color: var(--ink-secondary);
      font-variant-numeric: tabular-nums;
    }
    .page-controls[hidden] { display: none; }
    .ledger-list[aria-busy="true"] { opacity: .6; }
    .ledger-row.active { box-shadow: inset 3px 0 var(--accent); }
    .ledger-controls .inbox-tab { padding: 6px 9px; font-size: 13px; }
    .draft-hint { color: var(--ink-muted); font-size: 13px; }
    .ledger-empty .btn { display: block; margin: 12px auto; }
    .dossier-title, .finding-item, .audit-val { overflow-wrap: anywhere; }
    .dossier-header > div:last-child { min-width: 0; }
    .scan-head, .section-header-row { flex-wrap: wrap; }

    .inbox-tabs {
      display: flex;
      align-items: center;
      gap: 4px;
      flex-wrap: wrap;
    }
    .inbox-tab {
      font-family: var(--font-sans);
      font-size: 13.5px;
      font-weight: 600;
      letter-spacing: -0.015em;
      padding: 6px 12px;
      border-radius: 9999px;
      border: none;
      background: transparent;
      color: var(--ink-muted);
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 5px;
      transition: background-color 0.12s ease, color 0.12s ease;
    }
    .inbox-tab:hover:not(.active) {
      background: var(--fill);
      color: var(--ink-primary);
    }
    .inbox-tab.active, .inbox-tab.active:hover {
      background: var(--btn-primary-bg);
      color: var(--btn-primary-ink);
    }
    .inbox-tab-count {
      font-family: var(--font-mono);
      font-size: 12px;
      opacity: 0.78;
    }

    .ledger-list {
      flex: 1;
      min-height: 0;
      overflow-y: auto;
      padding: 2px 10px 16px;
      display: flex;
      flex-direction: column;
      gap: 3px;
    }

    .ledger-row {
      flex-shrink: 0;
      display: grid;
      grid-template-columns: 44px minmax(0, 1fr);
      gap: 12px;
      align-items: center;
      padding: 11px 12px;
      border-radius: 14px;
      cursor: pointer;
      transition: background-color 0.12s ease;
    }
    .ledger-row:hover { background: var(--fill); }
    .ledger-row.active { background: var(--fill-selected); }

    .row-score {
      position: relative;
      font-family: var(--font-sans);
      font-size: 15px;
      font-weight: 700;
      letter-spacing: -0.03em;
      line-height: 1;
      font-variant-numeric: tabular-nums;
      height: 36px;
      width: 44px;
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .tier-hot { background: var(--score-hot-bg); color: var(--score-hot-ink); }
    .row-score.tier-hot::after {
      content: "";
      position: absolute;
      top: 5px;
      right: 5px;
      width: 5px;
      height: 5px;
      border-radius: 50%;
      background: var(--accent);
    }
    .tier-warm { background: var(--score-warm-bg); color: var(--score-warm-ink); }
    .tier-cold { background: var(--score-cold-bg); color: var(--score-cold-ink); }

    .row-body { min-width: 0; }
    .row-title {
      margin: 0;
      font-size: 15px;
      font-weight: 600;
      letter-spacing: -0.02em;
      color: var(--ink-primary);
      line-height: 1.3;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .row-foot {
      margin-top: 4px;
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 13px;
      color: var(--ink-muted);
      min-width: 0;
    }
    .row-source {
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .chip {
      display: inline-flex;
      align-items: center;
      padding: 3px 10px;
      border-radius: 9999px;
      font-size: 12.5px;
      font-weight: 500;
      background: var(--fill);
      color: var(--ink-secondary);
    }
    .ledger-row.active .chip {
      background: var(--surface-bg);
    }
    .budget-inline {
      font-weight: 600;
      color: var(--ink-primary);
      white-space: nowrap;
      flex-shrink: 0;
    }
    .chip-budget {
      background: var(--fill);
      color: var(--ink-primary);
      font-weight: 600;
      white-space: nowrap;
    }
    .chip-stage { text-transform: capitalize; }

    .ledger-empty {
      padding: 24px 12px;
      font-size: 15px;
      color: var(--ink-muted);
    }

    /* Right Pane: Prospect Details */
    .dossier-pane {
      background: var(--surface-glass);
      backdrop-filter: blur(14px) saturate(135%);
      -webkit-backdrop-filter: blur(14px) saturate(135%);
      padding: 28px 36px 48px;
      min-height: 0;
      overflow-y: auto;
    }
    .workbench.is-empty .dossier-pane {
      background: transparent;
      backdrop-filter: none;
      -webkit-backdrop-filter: none;
    }

    .dossier-inner {
      max-width: 920px;
    }

    /* Clean Empty Workspace */
    .empty-canvas {
      height: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
      padding: 32px 24px;
      gap: 22px;
    }
    .empty-heading {
      margin: 0;
      font-size: 38px;
      font-weight: 700;
      letter-spacing: -0.045em;
      line-height: 1.1;
      color: var(--ink-primary);
    }
    .empty-actions {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
      flex-wrap: wrap;
    }

    /* Dossier Header */
    .dossier-header {
      display: grid;
      grid-template-columns: auto minmax(0, 1fr);
      gap: 18px;
      align-items: center;
      padding-bottom: 20px;
      border-bottom: 1px solid var(--hairline);
    }

    .score-seal {
      width: 68px;
      height: 68px;
      padding: 0;
      border-radius: 16px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 3px;
      flex-shrink: 0;
    }
    .score-seal.tier-hot .score-seal-tier {
      color: var(--accent);
    }
    .score-seal-num {
      font-family: var(--font-sans);
      font-size: 24px;
      font-weight: 700;
      letter-spacing: -0.04em;
      line-height: 1;
      font-variant-numeric: tabular-nums;
    }
    .score-seal-tier {
      margin: 0;
      font-size: 12px;
      font-weight: 600;
      line-height: 1;
      letter-spacing: -0.01em;
      text-transform: capitalize;
    }

    .dossier-title-row {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 12px;
      flex-wrap: wrap;
    }
    .dossier-title {
      margin: 0;
      font-size: 28px;
      font-weight: 700;
      letter-spacing: -0.04em;
      line-height: 1.15;
      color: var(--ink-primary);
      overflow-wrap: anywhere;
    }
    .dossier-meta {
      margin-top: 8px;
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      align-items: center;
      font-size: 14.5px;
      color: var(--ink-muted);
    }
    .dossier-actions {
      display: flex;
      gap: 6px;
      flex-shrink: 0;
    }

    /* Action-First Outreach Bar */
    .action-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
      padding: 16px 0;
      border-bottom: 1px solid var(--hairline);
    }
    .action-bar-left {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }
    .stage-select {
      padding: 8px 14px;
      font-size: 14px;
      font-weight: 600;
    }

    /* Dossier Sections */
    .dossier-section {
      padding: 20px 0;
      border-bottom: 1px solid var(--hairline);
    }
    .dossier-section:last-child { border-bottom: none; }

    .section-heading {
      margin: 0 0 14px;
      font-size: 18px;
      font-weight: 700;
      letter-spacing: -0.03em;
      color: var(--ink-primary);
    }
    .section-header-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      margin-bottom: 12px;
    }
    .section-header-row .section-heading { margin: 0 auto 0 0; }

    .ai-note {
      margin: 16px 0 0;
      padding: 13px 16px;
      border-radius: 14px;
      background: var(--fill);
      font-size: 15px;
      color: var(--ink-primary);
    }

    .findings-list {
      margin: 0;
      padding: 0;
      list-style: none;
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px 24px;
    }
    .finding-item {
      display: flex;
      align-items: flex-start;
      gap: 10px;
      font-size: 15px;
      color: var(--ink-primary);
    }
    .finding-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: var(--accent);
      margin-top: 8px;
      flex-shrink: 0;
    }
    .finding-dot-signal { background: var(--ink-muted); }
    .finding-muted { color: var(--ink-secondary); }

    .skill-row {
      margin-top: 14px;
      display: flex;
      flex-wrap: wrap;
      gap: 7px;
    }
    .skill-tag {
      padding: 5px 13px;
      border-radius: 9999px;
      background: var(--fill);
      color: var(--ink-primary);
      font-size: 13.5px;
      font-weight: 500;
    }

    /* Soft Borderless 3x2 Inspection Tiles */
    .audit-strip {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 10px;
    }
    .audit-metric {
      padding: 13px 16px;
      border-radius: 14px;
      background: var(--fill);
    }
    .audit-key {
      font-size: 13.5px;
      font-weight: 500;
      color: var(--ink-muted);
    }
    .audit-val {
      margin-top: 3px;
      font-size: 16px;
      font-weight: 600;
      letter-spacing: -0.02em;
      color: var(--ink-primary);
    }
    .audit-val-mono { font-family: var(--font-mono); font-variant-numeric: tabular-nums; }
    .val-ok { color: var(--ink-primary); }
    .val-bad { color: var(--accent); }

    /* Contact Grid */
    .contact-list {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: 12px 24px;
    }
    .contact-entry {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .contact-key {
      font-size: 13.5px;
      color: var(--ink-muted);
    }
    .contact-val {
      font-size: 15.5px;
      font-weight: 500;
      word-break: break-word;
    }

    .pitch-editor {
      width: 100%;
      min-height: 175px;
      resize: vertical;
      font-size: 15.5px;
      line-height: 1.65;
      padding: 15px 18px;
    }
    .notes-editor {
      width: 100%;
      min-height: 82px;
      resize: vertical;
      font-size: 15.5px;
      padding: 13px 18px;
    }

    .editor-footer {
      margin-top: 12px;
      display: flex;
      justify-content: flex-end;
      gap: 8px;
    }

    /* Interactive Step-by-Step Profile Wizard */
    .modal-backdrop {
      position: fixed;
      inset: 0;
      background: var(--backdrop);
      display: none;
      align-items: center;
      justify-content: center;
      padding: 20px;
      z-index: 60;
    }
    .modal-backdrop.open { display: flex; }
    body:has(.modal-backdrop.open) { overflow: hidden; }

    .modal-sheet {
      background: var(--surface-elevated);
      backdrop-filter: blur(22px) saturate(150%);
      -webkit-backdrop-filter: blur(22px) saturate(150%);
      border-radius: 26px;
      width: 100%;
      max-width: 640px;
      max-height: 88vh;
      overflow-y: auto;
      padding: 28px 32px 26px;
      box-shadow: var(--shadow-float);
      display: flex;
      flex-direction: column;
    }

    .wizard-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      margin-bottom: 24px;
    }

    .wizard-progress {
      display: flex;
      align-items: center;
      gap: 8px;
      flex: 1;
      max-width: 240px;
    }

    .step-bar-seg {
      height: 32px;
      flex: 1;
      background: transparent;
      border: none;
      padding: 0;
      cursor: pointer;
      display: flex;
      align-items: center;
    }
    .step-bar-seg::after {
      content: "";
      width: 100%;
      height: 5px;
      border-radius: 9999px;
      background: var(--fill);
      transition: background-color 0.18s ease, opacity 0.18s ease;
    }
    .step-bar-seg.done::after {
      background: var(--btn-primary-bg);
      opacity: 0.45;
    }
    .step-bar-seg.active::after {
      background: var(--btn-primary-bg);
      opacity: 1;
    }

    .wizard-step-count {
      font-family: var(--font-mono);
      font-size: 13px;
      font-weight: 600;
      color: var(--ink-muted);
    }

    .wizard-body {
      min-height: 290px;
      display: flex;
      flex-direction: column;
      justify-content: flex-start;
      animation: stepIn 0.18s ease;
    }

    @keyframes stepIn {
      from { opacity: 0; transform: translateY(6px); }
      to { opacity: 1; transform: translateY(0); }
    }

    .wizard-question {
      margin: 0 0 20px;
      font-size: 28px;
      font-weight: 700;
      letter-spacing: -0.04em;
      line-height: 1.15;
      color: var(--ink-primary);
    }

    .wizard-sublabel {
      margin: 20px 0 10px;
      font-size: 14.5px;
      font-weight: 600;
      color: var(--ink-secondary);
    }

    .choice-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px;
    }

    .choice-tile {
      text-align: left;
      padding: 15px 18px;
      border-radius: 18px;
      border: none;
      background: var(--fill);
      color: var(--ink-primary);
      cursor: pointer;
      font-family: var(--font-sans);
      font-size: 15.5px;
      font-weight: 600;
      letter-spacing: -0.02em;
      line-height: 1.25;
      transition: background-color 0.14s ease, color 0.14s ease, transform 0.1s ease;
    }
    .choice-tile:hover:not(.selected) { background: var(--fill-hover); }
    .choice-tile:active { transform: scale(0.985); }
    .choice-tile.selected {
      background: var(--btn-primary-bg);
      color: var(--btn-primary-ink);
    }
    .choice-tile.selected:hover {
      background: var(--btn-primary-hover);
      color: var(--btn-primary-ink);
    }

    .pill-cloud {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }

    .toggle-pill {
      max-width: 100%;
      overflow-wrap: anywhere;
      padding: 10px 18px;
      border-radius: 9999px;
      border: none;
      background: var(--fill);
      color: var(--ink-primary);
      cursor: pointer;
      font-family: var(--font-sans);
      font-size: 15px;
      font-weight: 600;
      letter-spacing: -0.016em;
      display: inline-flex;
      align-items: center;
      gap: 7px;
      transition: background-color 0.13s ease, color 0.13s ease, transform 0.1s ease;
    }
    .toggle-pill:hover:not(:disabled):not(.selected) { background: var(--fill-hover); }
    .toggle-pill:active:not(:disabled) { transform: scale(0.97); }
    .toggle-pill:disabled { opacity: 0.42; cursor: not-allowed; }
    .toggle-pill.selected {
      background: var(--btn-primary-bg);
      color: var(--btn-primary-ink);
    }
    .toggle-pill.selected:hover:not(:disabled) {
      background: var(--btn-primary-hover);
      color: var(--btn-primary-ink);
    }
    .wizard-hint {
      font-size: 13.5px;
      color: var(--accent);
      font-weight: 500;
    }
    .toggle-pill-rm {
      opacity: 0.7;
      font-size: 16px;
      line-height: 1;
    }

    .inline-add {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-top: 14px;
      width: 100%;
      min-width: 0;
    }
    .inline-add .field-input {
      flex: 1;
      min-width: 0;
      width: 100%;
    }
    .inline-add .btn {
      flex-shrink: 0;
    }

    .wizard-input-lg {
      width: 100%;
      font-size: 17px;
      padding: 14px 20px;
    }

    .summary-strip {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-top: 18px;
    }

    .summary-pill {
      padding: 6px 14px;
      border-radius: 9999px;
      background: var(--fill);
      color: var(--ink-secondary);
      font-size: 14px;
      font-weight: 500;
    }

    .advanced-toggle {
      margin-top: 18px;
    }
    .advanced-toggle summary {
      cursor: pointer;
      font-size: 14px;
      font-weight: 600;
      color: var(--ink-muted);
      list-style: none;
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
    .advanced-toggle summary::-webkit-details-marker { display: none; }
    .advanced-toggle summary:hover { color: var(--ink-primary); }
    .advanced-box {
      margin-top: 12px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .wizard-footer {
      margin-top: 26px;
      padding-top: 18px;
      border-top: 1px solid var(--hairline);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }
    .wizard-footer-right {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    /* Live Scan Progress Sheet */
    .scan-sheet {
      max-width: 660px;
    }

    .scan-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 14px;
      margin-bottom: 18px;
    }

    .scan-title-group {
      display: flex;
      align-items: center;
      gap: 12px;
      min-width: 0;
    }

    .pulse-dot {
      width: 11px;
      height: 11px;
      border-radius: 50%;
      background: var(--accent);
      flex-shrink: 0;
      animation: livePulse 1.3s ease-in-out infinite;
    }
    .pulse-dot.is-done {
      animation: none;
      background: var(--ink-primary);
    }
    .pulse-dot.is-error {
      animation: none;
      background: var(--accent);
    }

    @keyframes livePulse {
      0%, 100% { transform: scale(1); opacity: 1; }
      50% { transform: scale(1.45); opacity: 0.45; }
    }

    .scan-heading {
      margin: 0;
      font-size: 24px;
      font-weight: 700;
      letter-spacing: -0.04em;
      line-height: 1.15;
    }

    .scan-meta-right {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-shrink: 0;
    }

    .scan-timer {
      font-family: var(--font-mono);
      font-size: 14px;
      font-weight: 600;
      font-variant-numeric: tabular-nums;
      color: var(--ink-muted);
    }

    .scan-bar-track {
      height: 7px;
      border-radius: 9999px;
      background: var(--fill);
      overflow: hidden;
      margin-bottom: 18px;
    }

    .scan-bar-fill {
      height: 100%;
      width: 6%;
      border-radius: 9999px;
      background: var(--btn-primary-bg);
      transition: width 0.35s ease;
    }

    .scan-counters {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 10px;
      margin-bottom: 18px;
    }

    .scan-counter-tile {
      padding: 12px 16px;
      border-radius: 16px;
      background: var(--fill);
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .scan-counter-num {
      font-family: var(--font-sans);
      font-size: 24px;
      font-weight: 700;
      letter-spacing: -0.03em;
      line-height: 1.1;
      font-variant-numeric: tabular-nums;
      color: var(--ink-primary);
    }
    .scan-counter-num.is-ok { color: var(--accent); }
    .scan-counter-label {
      font-size: 13.5px;
      font-weight: 500;
      color: var(--ink-muted);
    }

    .scan-sources {
      display: flex;
      flex-direction: column;
      gap: 8px;
      margin-bottom: 16px;
    }

    .scan-src-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 14px;
      padding: 12px 16px;
      border-radius: 14px;
      background: var(--fill);
      transition: background-color 0.16s ease, opacity 0.16s ease;
    }
    .scan-src-row.is-pending { opacity: 0.52; }
    .scan-src-row.is-active { background: var(--fill-hover); }

    .scan-src-left {
      display: flex;
      align-items: center;
      gap: 10px;
      min-width: 0;
    }

    .src-state-dot {
      width: 9px;
      height: 9px;
      border-radius: 50%;
      background: var(--ink-muted);
      flex-shrink: 0;
    }
    .scan-src-row.is-active .src-state-dot {
      background: var(--btn-primary-bg);
      animation: livePulse 1.1s ease-in-out infinite;
    }
    .scan-src-row.is-done .src-state-dot {
      background: var(--ink-primary);
    }
    .scan-src-row.is-err .src-state-dot {
      background: var(--accent);
    }

    .scan-src-name {
      font-size: 15px;
      font-weight: 600;
      color: var(--ink-primary);
      white-space: nowrap;
    }

    .scan-src-detail {
      font-size: 13.5px;
      color: var(--ink-secondary);
      text-align: right;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      max-width: 340px;
    }

    .scan-feed {
      max-height: 195px;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 6px;
      padding-top: 4px;
    }

    .scan-feed-lead {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 9px 12px;
      border-radius: 12px;
      background: var(--surface-bg);
      cursor: pointer;
      text-align: left;
      border: none;
      width: 100%;
      font-family: var(--font-sans);
      color: var(--ink-primary);
      transition: background-color 0.12s ease;
      animation: stepIn 0.16s ease;
    }
    .scan-feed-lead:hover { background: var(--fill); }

    .scan-feed-score {
      font-family: var(--font-mono);
      font-size: 13.5px;
      font-weight: 600;
      padding: 3px 9px;
      border-radius: 9999px;
      flex-shrink: 0;
    }
    .scan-feed-title {
      font-size: 14.5px;
      font-weight: 600;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      flex: 1;
      min-width: 0;
    }
    .scan-feed-log {
      font-size: 13.5px;
      color: var(--ink-muted);
      padding: 2px 6px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    /* Hosted Auth & Demo Mode Chrome */
    .demo-bar {
      display: none;
      background: var(--btn-primary-bg);
      color: var(--btn-primary-ink);
      padding: 9px 28px;
      font-size: 14px;
      font-weight: 500;
      align-items: center;
      justify-content: space-between;
      gap: 14px;
      flex-wrap: wrap;
      flex-shrink: 0;
    }
    .demo-bar.visible { display: flex; }
    .demo-bar-text {
      display: inline-flex;
      align-items: center;
      gap: 9px;
    }
    .demo-dot {
      width: 7px;
      height: 7px;
      border-radius: 9999px;
      background: var(--accent);
      flex-shrink: 0;
    }
    .demo-bar .btn-accent {
      background: var(--accent);
      color: #f8f9fb;
      padding: 6px 15px;
      font-size: 13.5px;
    }
    .demo-bar .btn-accent:hover {
      background: #e54310;
    }
    .auth-tabs {
      display: inline-flex;
      gap: 4px;
      background: var(--fill);
      padding: 4px;
      border-radius: 9999px;
      margin-bottom: 20px;
    }
    .auth-tab {
      border: none;
      background: transparent;
      color: var(--ink-muted);
      font-family: var(--font-sans);
      font-size: 14px;
      font-weight: 600;
      padding: 8px 18px;
      border-radius: 9999px;
      cursor: pointer;
    }
    .auth-tab.active {
      background: var(--btn-primary-bg);
      color: var(--btn-primary-ink);
    }
    .auth-form {
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    .auth-field {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .auth-field label {
      font-size: 13.5px;
      font-weight: 600;
      color: var(--ink-secondary);
      padding-left: 4px;
    }
    .auth-msg {
      display: none;
      padding: 11px 16px;
      border-radius: 14px;
      background: var(--fill);
      color: var(--ink-primary);
      font-size: 14px;
      font-weight: 500;
    }
    .auth-msg.visible { display: block; }
    .auth-msg.is-error {
      background: var(--score-hot-bg);
      color: var(--score-hot-ink);
    }
    .account-meta {
      padding: 8px 14px 10px;
      border-bottom: 1px solid var(--hairline);
      margin-bottom: 4px;
    }
    .account-email {
      font-size: 13.5px;
      font-weight: 600;
      color: var(--ink-primary);
      word-break: break-all;
    }
    .account-quota {
      font-size: 12.5px;
      color: var(--ink-muted);
      margin-top: 3px;
    }

    @media (max-width: 960px) {
      .shell {
        height: auto;
        min-height: 100vh;
        overflow-x: clip;
        overflow-y: visible;
      }
      .workbench {
        grid-template-columns: 1fr;
        overflow: visible;
      }
      .ledger-pane {
        border-right: none;
        border-bottom: 1px solid var(--hairline);
        overflow: visible;
      }
      .workbench:not(.is-empty) .ledger-list {
        max-height: 280px;
        overflow-y: auto;
      }
      .dossier-pane {
        max-height: none;
        overflow: visible;
        padding: 20px 18px 36px;
        min-width: 0;
      }
    }

    @media (max-width: 640px) {
      .lead-filters select { min-height: 40px; }
      .ledger-controls .inbox-tab { min-height: 36px; }
      .scan-meta-right { flex-wrap: wrap; max-width: 100%; }
      .section-header-row { gap: 6px; }
      .topbar { padding: 10px 14px; gap: 10px; }
      .brand-wordmark { font-size: 20px; }
      .topbar-actions { width: 100%; gap: 6px; }
      .topbar-actions .btn, .topbar-actions summary.btn {
        padding: 7px 11px;
        font-size: 13px;
      }
      .export-popover { max-width: calc(100vw - 24px); }
      #clearMenu .export-popover { left: 0; right: auto; }
      .ribbon { padding: 12px 14px; gap: 12px; }
      .metrics-strip { gap: 12px 16px; width: 100%; }
      .metric-num { font-size: 17px; }
      .metric-label { font-size: 14px; }
      .quick-audit { width: 100%; min-width: 0; gap: 8px; }
      .quick-audit .field-input { flex: 1 1 100%; min-width: 0; width: 100%; }
      .quick-audit .cselect { flex: 1 1 0; min-width: 0; }
      .quick-audit .cselect-trigger { width: 100%; padding: 9px 14px; font-size: 14px; }
      .quick-audit .cselect-menu { left: 0; right: auto; min-width: 200px; max-width: calc(100vw - 28px); }
      .quick-audit #auditSubmitBtn { flex: 0 0 auto; padding: 9px 18px; font-size: 14.5px; }
      .demo-bar { padding: 10px 14px; gap: 10px; }
      .empty-heading { font-size: 30px; }
      .choice-grid { grid-template-columns: 1fr; }
      .modal-backdrop { padding: 12px; }
      .modal-sheet {
        padding: 20px 18px;
        border-radius: 22px;
        max-height: 90vh;
        overflow-x: hidden;
      }
      .wizard-top { margin-bottom: 16px; gap: 10px; }
      .wizard-body { min-height: 0; }
      .wizard-question { font-size: 22px; margin-bottom: 16px; }
      .wizard-footer { flex-wrap: wrap; gap: 8px; margin-top: 20px; }
      .wizard-footer-right { margin-left: auto; }
      .scan-counters { gap: 8px; }
      .scan-counter-tile { padding: 10px 12px; }
      .scan-counter-num { font-size: 20px; }
      .scan-src-row { flex-direction: column; align-items: flex-start; gap: 4px; }
      .scan-src-detail { max-width: 100%; text-align: left; white-space: normal; }
      .findings-list { grid-template-columns: 1fr; }
      .audit-strip { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .dossier-header { grid-template-columns: 1fr; }
      .dossier-title { font-size: 23px; }
      .action-bar { gap: 10px; }
      .action-bar-left { gap: 6px; }
      .action-bar-left .btn { padding: 9px 15px; font-size: 14px; }
    }

    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after { transition: none !important; animation: none !important; }
    }
    .place-form { display: grid; gap: 12px; margin-top: 20px; }
    .place-form label, .place-item { display: grid; gap: 6px; font-size: 13px; }
    .place-controls { display: grid; gap: 10px; grid-template-columns: minmax(0, 1fr) auto; align-items: end; }
    .place-caption, .place-item span { color: var(--ink-secondary); font-size: 13px; line-height: 1.55; }
    .place-caption { margin: 12px 0; }
    .place-item { border-top: 1px solid var(--hairline); padding: 14px 0; overflow-wrap: anywhere; }
    .place-item strong { font-size: 15px; }
    .place-item a, .place-caption a { color: inherit; text-decoration: underline; text-underline-offset: 3px; }
    .place-scope { padding: 10px 14px; border-left: 3px solid var(--accent); background: var(--surface-glass-strong);
      display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: 13px; overflow-wrap: anywhere; }
    .place-scope button { flex-shrink: 0; }
    .place-scope[hidden] { display: none; }
    #placeResults { overflow-wrap: anywhere; }
    #placeResults .btn { margin-bottom: 14px; }
    #placeFinder .modal-sheet { max-width: 610px; }
    #placeFinder select { background: var(--surface-elevated); color: var(--ink-primary); }
    /* Workspace hierarchy and interaction */
    :root { --ease-out: cubic-bezier(.18,.8,.26,1); }
    [data-theme="dark"] { color-scheme: dark; }
    .topbar { padding-block: 12px; }
    .topbar-actions .btn { min-height: 38px; }
    .btn, .cselect-trigger, .toggle-pill, .choice-tile, .inbox-tab, .auth-tab, .scan-feed-lead {
      transition: background-color .2s, color .2s, box-shadow .2s, border-color .2s, transform .2s var(--ease-out), opacity .2s;
      touch-action: manipulation;
    }
    .btn:not(:disabled):active, .toggle-pill:not(:disabled):active, .cselect-trigger:active,
    .auth-tab:active, .inbox-tab:active, .choice-tile:active { transform: scale(.965); }
    .btn-primary:hover:not(:disabled) { box-shadow: 0 4px 14px #11152124; }
    .btn svg, .search-box svg, .place-item svg { width: 17px; height: 17px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linejoin: round; stroke-linecap: round; }
    #themeBtn { padding-inline: 12px; }
    #themeBtn svg { transition: transform .36s var(--ease-out); }
    #themeBtn:hover svg { transform: rotate(-24deg); }
    .field-input, .field-select, .field-textarea, .lead-filters select {
      border: 1px solid var(--hairline); border-radius: 13px; min-width: 0;
      transition: background-color .2s, border-color .2s, box-shadow .2s;
    }
    .field-input:focus, .field-textarea:focus, .field-select:focus-visible, .lead-filters select:focus-visible {
      box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent) 15%, transparent);
      border-color: var(--accent); outline: none;
    }
    .quick-audit .field-input, .search-box .field-input { border-radius: 999px; }
    .quick-audit .field-input { background: var(--surface-elevated); }
    .demo-bar { background: var(--surface-side); border-bottom: 1px solid var(--hairline); color: var(--ink-secondary); padding-block: 7px; }
    .demo-bar .btn-accent { color: var(--ink-primary); background: none; font-size: 13px; text-decoration: underline; text-underline-offset: 3px; }
    .demo-bar .btn-accent:hover { background: var(--fill); }
    .demo-bar-text { font-weight: 500; }
    .metrics-strip { font-variant-numeric: tabular-nums; }
    .metric-num-hot { color: #bc3609; }
    [data-theme="dark"] .metric-num-hot { color: #ff8c61; }
    .search-box { display: block; position: relative; }
    .search-box svg { position: absolute; left: 14px; top: 50%; transform: translateY(-50%); color: var(--ink-muted); }
    .search-box .field-input { padding-left: 40px; background: var(--surface-elevated); }
    .ledger-controls { gap: 12px; padding: 18px 16px 10px; }
    .lead-filters select { min-height: 38px; padding: 8px; border-radius: 10px; }
    select { cursor: pointer; }
    @supports (appearance: base-select) {
      select, select::picker(select) { appearance: base-select; }
      select::picker(select) {
        min-width: max(anchor-size(width), 156px); max-width: calc(100vw - 24px); max-height: min(44dvh,370px);
        color: var(--ink-primary); background: var(--surface-elevated); border: 1px solid var(--hairline);
        border-radius: 16px; padding: 5px; margin-block: 5px; box-shadow: var(--shadow-float);
        scrollbar-width: thin; backdrop-filter: blur(22px);
      }
      select::picker-icon { transition: rotate .24s; }
      select:open::picker-icon { rotate: 180deg; }
      select option { border-radius: 10px; padding: 10px 12px; font: 500 14px var(--font-sans); cursor: pointer; }
      select option:checked { background: var(--fill); }
      select option:hover, select option:focus-visible { background: var(--fill-hover); }
      select option::checkmark { color: var(--accent); order: 1; margin-left: auto; }
      select:open::picker(select) { animation: popIn .18s var(--ease-out); }
    }
    .cselect:not(.is-open) .cselect-menu { visibility: hidden; }
    .cselect-menu { max-height: min(48dvh, 360px); }
    .cselect.opens-up .cselect-menu { bottom: calc(100% + 8px); top: auto; transform-origin: bottom center; }
    .cselect-option { flex-shrink: 0; }
    .export-menu[open] .export-popover { animation: popIn .2s var(--ease-out); }
    .ledger-controls .inbox-tab { font-size: 13.5px; min-height: 34px; padding: 6px 11px; }
    .inbox-tabs { flex-wrap: wrap; gap: 4px; }
    .ledger-list { scrollbar-width: thin; gap: 5px; }
    .ledger-row { padding: 14px 13px; transition: background-color .2s,box-shadow .2s; }
    .ledger-row.active { background: var(--surface-elevated); box-shadow: inset 3px 0 var(--accent),0 2px 8px #1519230a; }
    .row-title { font-size: 15px; line-height: 1.4; white-space: normal; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
    .row-foot { margin-top: 5px; }
    .row-source { color: var(--ink-secondary); font-size: 13px; }
    .row-score, .score-seal { font-variant-numeric: tabular-nums; }
    .dossier-pane, .modal-sheet { scrollbar-width: thin; scrollbar-color: var(--fill-hover) transparent; }
    .dossier-inner { max-width: 820px; margin-inline: auto; }
    .dossier-title { font-size: clamp(23px,2.05vw,29px); text-wrap: pretty; line-height: 1.24; }
    .dossier-meta { font-size: 14px; }
    .dossier-section { padding-block: 21px; }
    .section-heading { font-size: 18px; letter-spacing: -.025em; }
    .section-header-row .section-heading { margin-right: auto; }
    .field-textarea { background: var(--surface-elevated); font-weight: 400; letter-spacing: 0; line-height: 1.62; }
    .pitch-editor { min-height: 140px; max-height: 46vh; field-sizing: content; }
    .modal-sheet { max-height: 90dvh; overscroll-behavior: contain; }
    .modal-backdrop { backdrop-filter: blur(5px); }
    .modal-backdrop.open { animation: veil .18s ease; }
    .modal-backdrop.open .modal-sheet { animation: popIn .28s var(--ease-out); }
    .toggle-pill.selected, .choice-tile.selected { box-shadow: inset 0 0 0 1px var(--hairline); }
    .toggle-pill, .choice-tile, .inline-add, .wizard-footer { overflow-wrap: anywhere; }
    .inline-add { flex-wrap: wrap; }
    .inline-add .field-input { flex: 1 1 170px; }
    .inline-add .btn { max-width: 100%; }
    .wizard-sublabel { font-size: 14px; font-weight: 600; color: var(--ink-secondary); }
    .place-form { gap: 15px; margin-top: 8px; }
    .place-form label { font-size: 14px; font-weight: 550; }
    .place-form .field-input, .place-form .field-select { min-height: 45px; width: 100%; }
    .place-controls { align-items: end; }
    .place-controls button { min-height: 45px; }
    .place-caption { font-size: 14px; margin: 16px 0; }
    #placeFinder .modal-sheet > .place-caption:last-child { color: var(--ink-muted); font-size: 12.5px; margin-bottom: 0; }
    .notice-bar.is-error button { color: inherit; }
    .ledger-empty { display: grid; justify-items: center; gap: 10px; }
    .ledger-empty .btn { margin: 0; }
    .place-item { padding: 16px 0; grid-template-columns: 1fr auto; align-items: center; gap: 4px 14px; }
    .place-item span { font-size: 14px; }
    .place-item div { grid-column: 2; grid-row: 1 / 3; display: flex; flex-direction: column; gap: 8px; }
    .place-item strong { font-size: 16px; letter-spacing: -.02em; }
    .place-item a { text-decoration: none; background: var(--fill); padding: 8px 12px; font-weight: 550; text-align: center; border-radius: 18px; }
    .place-item a:hover { background: var(--fill-hover); }
    .place-scope { flex-shrink: 0; }
    .place-loading { display: flex; align-items: center; gap: 10px; }
    .place-loading::before { content: ""; width: 15px; height: 15px; border-radius: 50%; border: 2px solid var(--fill-hover); border-top-color: var(--accent); animation: rotating .85s linear infinite; }
    #placeResults:has(article) { animation: arrive .22s var(--ease-out); }
    .shell:has(#areaScope:not([hidden])) .metrics-strip { display: none; }
    .compact-toggle, .list-back { display: none; }
    ::view-transition-new(root) { animation: openTheme .4s var(--ease-out) both; }
    ::view-transition-old(root) { animation: none; }
    @keyframes openTheme { from { clip-path: circle(0% at 80% 0); } to { clip-path: circle(145% at 80% 0); } }
    @keyframes rotating { to { transform: rotate(360deg); } }
    @keyframes veil { from { opacity: 0; } }
    @keyframes popIn { from { opacity: 0; transform: translateY(7px) scale(.985); } }
    @keyframes arrive { from { opacity: .3; transform: translateX(6px); } }
    @media (min-width: 961px) {
      .dossier-pane.switching .dossier-inner { animation: arrive .24s var(--ease-out); }
      .ledger-controls { border-bottom: 1px solid var(--hairline); }
    }
    @media (max-width: 960px) {
      .workbench:not(.is-empty) .ledger-list { max-height: none; overflow: visible; }
      .workbench:not(.is-empty,.show-detail) .dossier-pane { display: none; }
      .workbench.show-detail .ledger-pane { display: none; }
      .workbench.show-detail .dossier-pane { animation: arrive .24s var(--ease-out); }
      .list-back { display: inline-flex; margin-bottom: 18px; }
      .shell:has(.show-detail) :is(.demo-bar,.ribbon) { display: none; }
      .dossier-header { grid-template-columns: auto minmax(0,1fr); gap: 13px; }
      .dossier-title { font-size: 22px; }
      .score-seal { width: 55px; height: 55px; border-radius: 14px; }
      .action-bar { flex-wrap: wrap; }
      .action-bar-left { flex-wrap: wrap; }
      .ledger-row { padding: 16px 14px; }
      .ledger-row.active { box-shadow: none; background: none; }
      .ledger-row:active { background: var(--fill); }
      .ledger-list { padding-bottom: 24px; }
      .topbar { gap: 8px; }
      .compact-toggle { display: inline-flex; min-height: 36px; }
      .ribbon { flex-wrap: wrap; gap: 8px; }
      .metrics-strip { width: auto; flex: 1; gap: 10px; }
      .metric-item { gap: 4px; }
      .metric-num { font-size: 16px; }
      .metric-label { font-size: 13px; }
      .quick-audit { flex: 1 1 100%; max-width: none; animation: popIn .2s var(--ease-out); }
      .ribbon:not(.expanded) .quick-audit { display: none; }
      .demo-explain { display: none; }
      .demo-bar.visible { flex-wrap: nowrap; }
      .demo-bar .btn { white-space: nowrap; }
      .ledger-controls .inbox-tab { min-height: 38px; }
      .modal-sheet { max-height: 92dvh; }
    }
    @media (max-width: 640px) {
      .topbar-actions { width: auto; flex: 1 1 auto; justify-content: flex-end; }
      .topbar-actions .btn { min-height: 38px; }
      .topbar-actions .export-popover { position: fixed; top: 100%; right: 12px; left: auto; }
      #clearMenu .export-popover { right: 12px; left: auto; }
      .demo-bar { gap: 4px; padding-block: 5px; }
      .ribbon { padding-block: 8px; }
      .compact-toggle { padding-inline: 12px; }
      .field-input, .field-select, .field-textarea { font-size: 16px; }
      .ledger-controls { padding: 14px 12px 6px; gap: 9px; }
      .place-item { grid-template-columns: 1fr; gap: 7px; }
      .place-item div { grid-column: 1; grid-row: auto; flex-direction: row; }
      .place-controls label { min-width: 0; }
      .place-form .field-select { padding-inline: 10px; }
      .place-scope { font-size: 12px; }
      .contact-entry { flex-wrap: wrap; }
      .wizard-footer-right { flex-wrap: wrap; }
      .dossier-title { font-size: 20px; }
      .quick-audit .cselect-menu { max-height: 36dvh; }
    }
    @media (max-width: 420px) {
      .metric-item:last-child { display: none; }
      .ledger-controls .inbox-tab { padding-inline: 9px; }
      .topbar-actions { gap: 4px; }
      .ledger-controls .lead-filters select { font-size: 12.5px; }
    }
    @media (max-width: 350px) {
      .metric-item:nth-child(3) { display: none; }
      .place-controls { grid-template-columns: 1fr; }
      .place-controls button { justify-self: stretch; }
    }
    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after, select::picker(select) { animation: none !important; transition: none !important; }
    }
  </style>
</head>
<body>
  <div class="shell">
    <header class="topbar">
      <a class="brand-mark" href="/" aria-label="Peepers">
        <svg width="30" height="30" viewBox="0 0 256 256" fill="none" aria-hidden="true">
          <path
            fill="var(--ink-primary)"
            fill-rule="evenodd"
            d="M44 24 H152 L212 84 V112 L152 172 H96 V200 L64 232 H44 Z M96 68 H136 L166 98 L136 128 H96 Z"
          />
          <polygon fill="var(--accent)" points="132,82 148,98 132,114 116,98" />
        </svg>
        <span class="brand-wordmark">peepers</span>
      </a>

      <div class="topbar-actions">
        <button id="configBtn" type="button" class="btn btn-ghost is-hidden">Profile</button>
        <button id="themeBtn" type="button" class="btn btn-ghost">Dark</button>
        <details id="clearMenu" class="export-menu is-hidden">
          <summary class="btn btn-ghost">Clear</summary>
          <div class="export-popover">
            <button type="button" onclick="clearLeadsScope('last_scan').catch(reportError)">Remove last scan</button>
            <button type="button" onclick="clearLeadsScope('dismissed').catch(reportError)">Clear skipped</button>
            <button type="button" class="is-danger" onclick="clearLeadsScope('all').catch(reportError)">Clear all prospects</button>
          </div>
        </details>
        <details id="exportMenu" class="export-menu is-hidden">
          <summary class="btn">Export</summary>
          <div class="export-popover">
            <a href="/api/export?format=csv" download="peepers-customers.csv" onclick="closeMenus()">CSV</a>
            <a href="/api/export?format=md" download="peepers-digest.md" onclick="closeMenus()">Markdown</a>
            <a href="/api/export?format=json" download="peepers-customers.json" onclick="closeMenus()">JSON</a>
          </div>
        </details>
        <button class="btn" type="button" onclick="openPlaceFinder()"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="2.6"/></svg>Find local</button>
        <button id="scanBtn" type="button" class="btn btn-primary is-hidden">New scan</button>
        <button id="authSignInBtn" type="button" class="btn btn-ghost is-hidden" onclick="openAuthModal('login')">Sign in</button>
        <button id="authSignUpBtn" type="button" class="btn btn-primary is-hidden" onclick="openAuthModal('signup')">Create account</button>
        <details id="accountMenu" class="export-menu is-hidden">
          <summary id="accountSummaryBtn" class="btn btn-ghost">Account</summary>
          <div class="export-popover">
            <div class="account-meta">
              <div id="accountEmailText" class="account-email"></div>
              <div id="accountQuotaText" class="account-quota"></div>
            </div>
            <button type="button" onclick="openConfigModal(0); closeMenus();">Edit profile</button>
            <button type="button" class="is-danger" onclick="logoutAccount().catch(reportError)">Sign out</button>
          </div>
        </details>
      </div>
    </header>

    <section class="ribbon" aria-label="Pipeline metrics and site inspector">
      <div class="metrics-strip">
        <div class="metric-item">
          <span id="statTotal" class="metric-num">0</span>
          <span id="statTotalLabel" class="metric-label">prospects</span>
        </div>
        <div class="metric-item">
          <span id="statHot" class="metric-num metric-num-hot">0</span>
          <span class="metric-label">hot</span>
        </div>
        <div class="metric-item">
          <span id="statWarm" class="metric-num metric-num-warm">0</span>
          <span class="metric-label">warm</span>
        </div>
        <div class="metric-item">
          <span id="statWon" class="metric-num metric-num-ok">0</span>
          <span class="metric-label">won</span>
        </div>
      </div>

      <button class="btn compact-toggle" type="button" aria-controls="quickAuditForm" aria-expanded="false" onclick="toggleAudit(this)">Check site</button>
      <form id="quickAuditForm" class="quick-audit">
        <input
          id="auditUrlInput"
          class="field-input"
          type="text"
          placeholder="Website URL"
          aria-label="Website URL"
          required
        />
        <div class="cselect cselect-align-right" id="auditCategoryDropdown" data-cselect="auditCategory">
          <input type="hidden" id="auditCategorySelect" value="" />
          <button
            type="button"
            class="cselect-trigger"
            id="auditCategoryTrigger"
            aria-haspopup="listbox"
            aria-expanded="false"
            aria-label="Category"
            onclick="toggleCustomSelect('auditCategoryDropdown')"
          >
            <span class="cselect-label" id="auditCategoryLabel">Any site</span>
            <svg class="cselect-chevron" viewBox="0 0 14 14" fill="none" aria-hidden="true">
              <path d="M3.25 5.25 7 9l3.75-3.75" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </button>
          <div class="cselect-menu" role="listbox" aria-labelledby="auditCategoryTrigger">
            <button type="button" class="cselect-option is-selected" role="option" aria-selected="true" data-value="" onclick="selectAuditCategory('', 'Any site')"><span>Any site</span><svg class="cselect-check" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3.5 8.5 6.5 11.5 12.5 4.75" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" /></svg></button>
            <div class="cselect-sep" role="separator"></div>
            <button type="button" class="cselect-option" role="option" aria-selected="false" data-value="dentist" onclick="selectAuditCategory('dentist', 'Dentist')"><span>Dentist</span><svg class="cselect-check" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3.5 8.5 6.5 11.5 12.5 4.75" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" /></svg></button>
            <button type="button" class="cselect-option" role="option" aria-selected="false" data-value="clinic" onclick="selectAuditCategory('clinic', 'Clinic')"><span>Clinic</span><svg class="cselect-check" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3.5 8.5 6.5 11.5 12.5 4.75" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" /></svg></button>
            <button type="button" class="cselect-option" role="option" aria-selected="false" data-value="restaurant" onclick="selectAuditCategory('restaurant', 'Restaurant')"><span>Restaurant</span><svg class="cselect-check" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3.5 8.5 6.5 11.5 12.5 4.75" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" /></svg></button>
            <button type="button" class="cselect-option" role="option" aria-selected="false" data-value="salon" onclick="selectAuditCategory('salon', 'Salon')"><span>Salon</span><svg class="cselect-check" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3.5 8.5 6.5 11.5 12.5 4.75" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" /></svg></button>
            <button type="button" class="cselect-option" role="option" aria-selected="false" data-value="gym" onclick="selectAuditCategory('gym', 'Gym')"><span>Gym</span><svg class="cselect-check" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3.5 8.5 6.5 11.5 12.5 4.75" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" /></svg></button>
            <button type="button" class="cselect-option" role="option" aria-selected="false" data-value="lawyer" onclick="selectAuditCategory('lawyer', 'Law firm')"><span>Law firm</span><svg class="cselect-check" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3.5 8.5 6.5 11.5 12.5 4.75" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" /></svg></button>
            <button type="button" class="cselect-option" role="option" aria-selected="false" data-value="boutique" onclick="selectAuditCategory('boutique', 'Retail')"><span>Retail</span><svg class="cselect-check" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3.5 8.5 6.5 11.5 12.5 4.75" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" /></svg></button>
            <button type="button" class="cselect-option" role="option" aria-selected="false" data-value="real_estate" onclick="selectAuditCategory('real_estate', 'Real estate')"><span>Real estate</span><svg class="cselect-check" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3.5 8.5 6.5 11.5 12.5 4.75" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" /></svg></button>
            <button type="button" class="cselect-option" role="option" aria-selected="false" data-value="hotel" onclick="selectAuditCategory('hotel', 'Hotel')"><span>Hotel</span><svg class="cselect-check" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3.5 8.5 6.5 11.5 12.5 4.75" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" /></svg></button>
          </div>
        </div>
        <button id="auditSubmitBtn" type="submit" class="btn">Inspect</button>
      </form>
    </section>

    <div id="demoBanner" class="demo-bar" role="region" aria-label="Demo workspace notice">
      <span class="demo-bar-text">
        <span class="demo-dot" aria-hidden="true"></span>
        <span>Demo workspace</span><span class="demo-explain">Sign up to save prospects and run scans.</span>
      </span>
      <button type="button" class="btn btn-accent" onclick="openAuthModal('signup')">Create free account</button>
    </div>

    <div id="statusBanner" class="notice-bar" role="status" aria-live="polite">
      <span id="statusText"></span>
      <button type="button" class="btn btn-ghost btn-sm" onclick="hideBanner()">Dismiss</button>
    </div>

    <div id="areaScope" class="place-scope" hidden>
      <strong id="areaText"></strong>
      <button class="btn btn-sm" onclick="leaveArea()">All prospects</button>
    </div>
    <main id="workbench" class="workbench is-empty">
      <aside class="ledger-pane" aria-label="Prospect list">
        <div class="ledger-controls">
          <label class="search-box">
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/></svg>
          <input
            id="searchInput"
            class="field-input"
            type="search"
            placeholder="Filter prospects, skills or notes"
            aria-label="Search prospects"
          />
          </label>
          <div class="lead-filters">
            <select id="tierFilter" aria-label="Filter by tier">
              <option value="">All tiers</option>
              <option value="hot">Hot</option>
              <option value="warm">Warm</option>
              <option value="cold">Cold</option>
            </select>
            <select id="sourceFilter" aria-label="Filter by source">
              <option value="">All sources</option>
            </select>
            <select id="leadSort" aria-label="Sort prospects">
              <option value="score">Top score</option>
              <option value="newest">Newest</option>
            </select>
          </div>
          <div id="inboxTabs" class="inbox-tabs" role="group" aria-label="Prospect stage"></div>
        </div>
        <div id="leadList" class="ledger-list"></div>
        <nav id="pageControls" class="page-controls" aria-label="Prospect pages" hidden>
          <button class="btn btn-sm" id="prevPage" onclick="loadLeads(state.offset - pageSize)">Previous</button>
          <span id="pageRange" aria-live="polite"></span>
          <button class="btn btn-sm" id="nextPage" onclick="loadLeads(state.offset + pageSize)">Next</button>
        </nav>
      </aside>

      <section id="inspector" class="dossier-pane" aria-label="Prospect details"></section>
    </main>
  </div>

  <!-- Hosted Auth Modal -->
  <div id="authModal" class="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="authHeading">
    <div class="modal-sheet" style="max-width: 440px;">
      <div class="wizard-top" style="margin-bottom: 14px;">
        <h2 id="authHeading" class="scan-heading">Create free account</h2>
        <button type="button" class="btn btn-ghost btn-sm" onclick="closeAuthModal()">Close</button>
      </div>
      <div class="auth-tabs" role="tablist">
        <button id="authTabSignup" type="button" class="auth-tab active" onclick="setAuthMode('signup')">Sign up</button>
        <button id="authTabLogin" type="button" class="auth-tab" onclick="setAuthMode('login')">Sign in</button>
      </div>
      <div id="authMsg" class="auth-msg"></div>
      <form id="authForm" class="auth-form">
        <div id="authNameWrap" class="auth-field">
          <label for="authNameInput">Name or studio (optional)</label>
          <input id="authNameInput" class="field-input" type="text" placeholder="Your name or studio" autocomplete="name" />
        </div>
        <div class="auth-field">
          <label for="authEmailInput">Email</label>
          <input id="authEmailInput" class="field-input" type="email" placeholder="you@studio.dev" autocomplete="email" required />
        </div>
        <div class="auth-field">
          <label for="authPasswordInput">Password</label>
          <input id="authPasswordInput" class="field-input" type="password" placeholder="At least 6 characters" autocomplete="current-password" minlength="6" required />
        </div>
        <button id="authSubmitBtn" type="submit" class="btn btn-primary" style="margin-top: 6px; width: 100%; justify-content: center;">Create free account</button>
      </form>
    </div>
  </div>

  <div id="placeFinder" class="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="placeTitle">
    <div class="modal-sheet">
      <div class="wizard-top">
        <h2 id="placeTitle" class="scan-heading">Find local businesses</h2>
        <button type="button" class="btn btn-ghost btn-sm" onclick="closePlaceFinder()">Close</button>
      </div>
      <form id="placeForm" class="place-form">
        <label>Location
          <input id="placeInput" class="field-input" required maxlength="160" placeholder="Neighborhood, city, country" />
        </label>
        <div class="place-controls">
          <label>Business type<select id="placeCategory" class="field-select"></select></label>
          <button class="btn btn-primary" type="submit">Search</button>
        </div>
      </form>
      <div id="placeResults" aria-live="polite"></div>
      <div class="place-caption">Only businesses inside the mapped boundary or with a matching local address qualify. Coverage varies by area. Data &copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>.</div>
    </div>
  </div>

  <!-- New Scan Launcher Sheet (asks what to scan before starting) -->
  <div id="newScanModal" class="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="newScanHeading">
    <div class="modal-sheet">
      <div class="wizard-top" style="margin-bottom: 18px;">
        <h2 id="newScanHeading" class="scan-heading">New scan</h2>
        <button type="button" class="btn btn-ghost btn-sm" onclick="closeNewScanModal()">Close</button>
      </div>
      <div id="newScanBody"></div>
      <div id="newScanFooter" class="wizard-footer"></div>
    </div>
  </div>

  <!-- Live Scan Progress Sheet -->
  <div id="scanModal" class="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="scanHeading">
    <div class="modal-sheet scan-sheet">
      <div class="scan-head">
        <div class="scan-title-group">
          <span id="scanPulseDot" class="pulse-dot" aria-hidden="true"></span>
          <h2 id="scanHeading" class="scan-heading">Scanning</h2>
        </div>
        <div class="scan-meta-right">
          <span id="scanTimer" class="scan-timer">0.0s</span>
          <button class="btn btn-ghost btn-sm" id="hideScanBtn" onclick="closeScanModal()">Hide</button>
          <button id="scanStopBtn" type="button" class="btn btn-sm" onclick="handleScanActionBtn()">Stop</button>
        </div>
      </div>

      <div class="scan-bar-track">
        <div id="scanBarFill" class="scan-bar-fill"></div>
      </div>

      <div class="scan-counters">
        <div class="scan-counter-tile">
          <span id="scanCheckedNum" class="scan-counter-num">0</span>
          <span class="scan-counter-label">Checked</span>
        </div>
        <div class="scan-counter-tile">
          <span id="scanFoundNum" class="scan-counter-num is-ok">0</span>
          <span class="scan-counter-label">Customers</span>
        </div>
        <div class="scan-counter-tile">
          <span id="scanFilteredNum" class="scan-counter-num">0</span>
          <span class="scan-counter-label">Filtered out</span>
        </div>
      </div>

      <div id="scanSourcesList" class="scan-sources"></div>
      <div id="scanFeed" class="scan-feed"></div>
    </div>
  </div>

  <!-- Interactive Step-by-Step Profile Wizard -->
  <div id="configModal" class="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="wizardQuestion">
    <div class="modal-sheet">
      <div class="wizard-top">
        <div class="wizard-progress" id="wizardProgress"></div>
        <span id="wizardStepCount" class="wizard-step-count">1 / 4</span>
        <button type="button" class="btn btn-ghost btn-sm" onclick="closeConfigModal()">Close</button>
      </div>
      <div id="wizardBody" class="wizard-body"></div>
      <div id="profileError" role="alert"></div>
      <div id="wizardFooter" class="wizard-footer"></div>
    </div>
  </div>

  <script>
    const state = {
      overview: null,
      offset: 0,
      drafts: new Map(),
      leads: [],
      selectedId: null,
      activeTab: 'inbox',
      draftConfig: null,
      wizardStep: 0,
      wizardHasChoice: false
    };

    const PRESET_SHORT_LABELS = {
      'web-dev': 'Websites & Full-Stack',
      'ecommerce': 'Shopify & E-Commerce',
      'mobile-app': 'Mobile Apps',
      'ai-automation': 'AI & Automation',
      'seo-performance': 'SEO & Speed',
      'security-devops': 'Security & DevOps',
      'saas-mvp': 'SaaS & MVPs'
    };

    const EXTRA_SKILLS_BY_PRESET = {
      'web-dev': ['Webflow', 'WordPress', 'Astro', 'Node.js', 'UI/UX Design', 'Vue'],
      'ecommerce': ['Liquid', 'Klaviyo', 'Store Speed', 'Subscriptions', 'CRO', 'Headless'],
      'mobile-app': ['Firebase', 'Supabase', 'Expo', 'Push Notifications', 'In-App Purchases'],
      'ai-automation': ['OpenAI', 'Gemini', 'WhatsApp Bots', 'Voice AI', 'HubSpot', 'Airtable'],
      'seo-performance': ['Local SEO', 'Google Ads', 'Schema', 'Lighthouse', 'Copywriting'],
      'security-devops': ['Cloudflare', 'Terraform', 'Linux', 'SOC2 Prep', 'Pen Testing'],
      'saas-mvp': ['Auth & Billing', 'Next.js', 'Supabase', 'Python', 'AI Features']
    };

    const BUSINESS_CATEGORIES = ${JSON.stringify(BUSINESS_CATEGORIES)};

    const QUICK_CITIES = ['New York, NY, US', 'London, England, GB', 'Toronto, Ontario, Canada',
      'Austin, Texas, US', 'Sydney, NSW, Australia', 'Berlin, Germany'];

    const finder = document.getElementById('placeFinder');
    const placeForm = document.getElementById('placeForm');
    const placeInput = document.getElementById('placeInput');
    const placeCategory = document.getElementById('placeCategory');
    const placeResults = document.getElementById('placeResults');
    for (const c of BUSINESS_CATEGORIES) placeCategory.add(new Option(c.label, c.id));
    placeCategory.value = 'restaurant';
    let lookup;
    let pendingLocalSearch;
    function toggleAudit(button) {
      const expanded = button.closest('.ribbon').classList.toggle('expanded');
      button.setAttribute('aria-expanded', String(expanded));
      button.textContent = expanded ? 'Close' : 'Check site';
      if (expanded) document.getElementById('auditUrlInput').focus();
    }

    function searchAsLocation() {
      clearPlaceResults();
      placeInput.value = searchInput.value.trim();
      openPlaceFinder();
    }

    function openPlaceFinder() {
      closeMenus();
      finder.classList.add('open');
      requestAnimationFrame(() => placeInput.focus());
    }
    function clearPlaceResults() {
      lookup?.abort();
      placeResults.replaceChildren();
    }
    function closePlaceFinder() {
      if (!finder.classList.contains('open')) return;
      if (new URLSearchParams(location.search).has('location') || new URLSearchParams(location.search).has('finder')) {
        history.replaceState(null, '', location.pathname);
      }
      clearPlaceResults();
      finder.classList.remove('open');
    }
    finder.addEventListener('click', e => { if (e.target === finder) closePlaceFinder(); });
    placeForm.addEventListener('input', clearPlaceResults);
    placeForm.addEventListener('submit', async event => {
      event.preventDefault();
      clearPlaceResults();
      const location = placeInput.value.trim(), category = placeCategory.value;
      if (!location) return placeInput.focus();
      lookup = new AbortController();
      const { signal } = lookup;
      placeResults.innerHTML = '<p role="status" class="place-caption place-loading">Checking the area and business addresses...</p>';
      try {
        const data = await api('/api/local-search?' + new URLSearchParams({ location, category }), { signal });
        if (signal.aborted) return;
        const proof = data.method === 'boundary' ? 'Inside the mapped boundary' : 'Matching local address';
        placeResults.innerHTML = '<p class="place-caption"><strong>' + esc(data.label) + '</strong><br>' +
          (data.businesses.length ? data.businesses.length + ' shown &middot; ' + proof :
            'No verified matches. Try a different business type or check the location.') + '</p>';
        if (data.businesses.length && state.overview) {
          const scan = document.createElement('button');
          scan.className = 'btn btn-primary btn-sm';
          scan.textContent = state.overview.demoMode ? 'Sign in to save leads' :
            state.overview.configured ? 'Scan this area for leads' : 'Set up a local scan';
          scan.disabled = liveScan.running;
          scan.onclick = () => {
            closePlaceFinder();
            if (state.overview.demoMode) {
              openAuthModal('login', 'Sign in to run a local scan and save matching prospects.');
              pendingLocalSearch = { location, category };
            } else if (!state.overview.configured) {
              openConfigModal(0, { location, category });
            } else {
              triggerScan({ sources: ['local-business'], cities: [location], categories: [category] });
            }
          };
          placeResults.append(scan);
        }
        for (const item of data.businesses) {
          const row = document.createElement('article');
          row.className = 'place-item';
          row.innerHTML = '<strong>' + esc(item.title.replace(' (' + category.replace(/_/g, ' ') + ')', '')) + '</strong><span>' + esc(item.address) +
            (item.phone ? ' &middot; ' + esc(item.phone) : '') + '</span><div>' +
            '<a target="_blank" rel="noopener" href="' + esc(item.osmUrl) + '">View on map</a>' +
            (item.website ? '<a target="_blank" rel="noopener" href="' + esc(item.website) + '">Website</a>' : '') + '</div>';
          placeResults.append(row);
        }
      } catch (error) {
        if (!signal.aborted) {
          const message = document.createElement('p');
          message.className = 'place-caption';
          message.textContent = error.message;
          placeResults.replaceChildren(message);
        }
      }
    });

    function scopeKey() {
      return 'peepers-area-' + (state.overview?.user?.id || 'local');
    }

    function setAreaScope(runId, label) {
      try {
        if (runId) sessionStorage.setItem(scopeKey(), JSON.stringify({ runId, label }));
        else sessionStorage.removeItem(scopeKey());
      } catch {}
      state.areaRun = runId;
      document.getElementById('areaScope').hidden = !runId;
      document.getElementById('areaText').textContent = label || '';
      document.querySelectorAll('#exportMenu a').forEach(link => {
        const url = new URL(link.href);
        if (runId) url.searchParams.set('areaRun', runId);
        else url.searchParams.delete('areaRun');
        link.href = url.href;
      });
    }

    function leaveArea() {
      setAreaScope(null);
      resetFilters();
      switchTab('all');
    }

    const WIZARD_SOURCES = [
      { key: 'exaBuyers', label: 'Exa AI search' },
      { key: 'localBusiness', label: 'Local businesses' },
      { key: 'redditBuyers', label: 'Reddit' },
      { key: 'hnBuyers', label: 'Hacker News' },
      { key: 'githubBounties', label: 'GitHub bounties' },
      { key: 'domainAudit', label: 'Specific domains' },
      { key: 'rssSignals', label: 'RSS feeds' }
    ];

    const CUSTOMER_TYPE_LABELS = {
      'smb-business': 'Local',
      'founder-buyer': 'Buyer',
      'paid-bounty': 'Bounty',
      'product-audit': 'Audit'
    };


    function esc(str) {
      return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    const pageSize = 50;
    const searchInput = document.getElementById('searchInput');
    const tierFilter = document.getElementById('tierFilter');
    const sourceFilter = document.getElementById('sourceFilter');
    const leadSort = document.getElementById('leadSort');

    function hasActiveFilters() {
      return Boolean(state.areaRun || searchInput.value.trim() || tierFilter.value || sourceFilter.value);
    }

    function resetFilters() {
      searchInput.value = '';
      tierFilter.value = '';
      sourceFilter.value = '';
      clearTimeout(searchTimer);
      state.offset = 0;
    }

    function reportError(error) {
      showBanner(error.message || 'Could not load prospects. Please try again.', true);
    }

    function showBanner(text, isError = false) {
      const bar = document.getElementById('statusBanner');
      bar.classList.toggle('is-error', Boolean(isError));
      document.getElementById('statusText').textContent = text;
      bar.classList.add('visible');
    }

    function hideBanner() {
      document.getElementById('statusBanner').classList.remove('visible');
    }

    let returnFocus;
    const dialogs = document.querySelectorAll('.modal-backdrop');
    const modalObserver = new MutationObserver(() => {
      const open = document.querySelector('.modal-backdrop.open');
      document.querySelector('.shell').inert = Boolean(open);
      if (open) {
        if (!returnFocus) returnFocus = document.activeElement;
        open.querySelector('input:not([type=hidden]), button:not(:disabled)')?.focus();
      } else {
        returnFocus?.focus();
        returnFocus = null;
      }
    });
    for (const dialog of dialogs) modalObserver.observe(dialog, { attributeFilter: ['class'] });

    function closeMenus() {
      document.getElementById('exportMenu').removeAttribute('open');
      document.getElementById('clearMenu').removeAttribute('open');
      document.getElementById('accountMenu')?.removeAttribute('open');
    }

    // Only replay idempotent workspace reads after a transient network or proxy failure.
    async function workspaceRead(path) {
      try {
        return await api(path);
      } catch (error) {
        if (!error.transient && !(error instanceof TypeError)) throw error;
        await new Promise(resolve => setTimeout(resolve, 550));
        return api(path);
      }
    }

    async function api(path, options = {}) {
      const res = await fetch(path, {
        headers: { 'Content-Type': 'application/json' },
        ...options
      });
      const data = await res.json().catch(() => {
        const error = new Error('Peepers is unavailable right now. Please retry in a moment.');
        error.transient = res.ok || res.status >= 500;
        throw error;
      });
      if (!res.ok) {
        if (res.status === 401 && data.authRequired) {
          openAuthModal('signup', data.error);
        }
        const error = new Error(data.error || ('HTTP ' + res.status));
        error.transient = res.status >= 500;
        throw error;
      }
      return data;
    }

    function syncTopbarControls() {
      const hosted = Boolean(state.overview?.hostedMode);
      const demo = Boolean(state.overview?.demoMode);
      const user = state.overview?.user || null;
      const configured = Boolean(state.overview?.configured);
      const totalStored = state.overview?.stats?.total ?? 0;
      const showingEmptyCanvas = totalStored === 0 && !hasActiveFilters();

      document.getElementById('demoBanner').classList.toggle('visible', demo);

      // Each action appears in exactly one place on screen at any time
      document.getElementById('configBtn').classList.toggle('is-hidden', !configured || demo);
      document.getElementById('clearMenu').classList.toggle('is-hidden', !!state.areaRun || totalStored === 0 || demo);
      document.getElementById('exportMenu').classList.toggle('is-hidden', totalStored === 0);
      document.getElementById('scanBtn').classList.toggle('is-hidden', !configured || (showingEmptyCanvas && !liveScan.running) || demo);

      document.getElementById('authSignInBtn').classList.toggle('is-hidden', !hosted || Boolean(user));
      document.getElementById('authSignUpBtn').classList.toggle('is-hidden', !hosted || Boolean(user) || demo);
      document.getElementById('accountMenu').classList.toggle('is-hidden', !hosted || !user);

      if (user) {
        const label = user.name || (user.email ? user.email.split('@')[0] : 'Account');
        document.getElementById('accountSummaryBtn').textContent = label;
        document.getElementById('accountEmailText').textContent = user.email || '';
        const q = state.overview?.exaQuota;
        document.getElementById('accountQuotaText').textContent = q
          ? ('Exa AI scans: ' + q.remainingToday + '/' + q.dailyLimit + ' left today')
          : 'Free sources unlimited';
      }
    }

    function renderInboxTabs() {
      const byStatus = state.overview?.stats?.byStatus || {};
      const inboxCount = byStatus.new || 0;
      const savedCount = byStatus.saved || 0;
      const contactedCount = (byStatus.contacted || 0) + (byStatus.replied || 0) + (byStatus.won || 0);
      const allCount = (state.overview?.stats?.total || 0) - (byStatus.dismissed || 0);

      const tabs = [
        { id: 'inbox', label: 'Inbox', count: inboxCount },
        { id: 'saved', label: 'Saved', count: savedCount },
        { id: 'contacted', label: 'Sent', count: contactedCount },
        { id: 'all', label: 'All', count: Math.max(0, allCount) }
      ];

      if (byStatus.dismissed || state.activeTab === 'dismissed') {
        tabs.push({ id: 'dismissed', label: 'Skipped', count: byStatus.dismissed || 0 });
      }
      document.getElementById('inboxTabs').innerHTML = tabs.map(t =>
        '<button type="button" aria-pressed="' + (state.activeTab === t.id) + '" class="inbox-tab ' + (state.activeTab === t.id ? 'active' : '') + '" onclick="switchTab(\\'' + t.id + '\\')">' +
          esc(t.label) +
          (!state.areaRun && t.count > 0 ? '<span class="inbox-tab-count">' + t.count + '</span>' : '') +
        '</button>'
      ).join('');
    }

    function switchTab(tabId) {
      closeDetail(false);
      state.offset = 0;
      state.activeTab = tabId;
      state.selectedId = null;
      renderInboxTabs();
      loadLeads();
    }

    async function clearLeadsScope(scope) {
      closeMenus();
      const label = {
        all: 'all prospects and scan history',
        last_scan: 'prospects added during the latest scan',
        dismissed: 'all skipped prospects'
      };
      if (scope !== 'all' && state.drafts.size) {
        showBanner('Save your edits before clearing prospects.', true);
        return;
      }
      if (!confirm('Permanently delete ' + label[scope] + '? This cannot be undone.')) return;
      const res = await api('/api/leads?scope=' + encodeURIComponent(scope), { method: 'DELETE' });
      state.selectedId = null;
      if (scope === 'all') {
        state.activeTab = 'inbox';
        resetFilters();
        state.drafts.clear();
      }
      await refreshWorkspace();
      if (res.removed > 0) {
        const label = scope === 'last_scan'
          ? 'Removed ' + res.removed + ' prospect' + (res.removed === 1 ? '' : 's') + ' from last scan.'
          : scope === 'dismissed'
            ? 'Cleared ' + res.removed + ' skipped prospect' + (res.removed === 1 ? '' : 's') + '.'
            : 'Cleared all prospects.';
        showBanner(label);
      } else {
        showBanner('Nothing to remove.');
      }
    }

    let overviewRequest = 0;
    async function loadOverview() {
      const request = ++overviewRequest;
      const overview = await workspaceRead('/api/overview');
      if (request !== overviewRequest) return;
      if (state.overview && state.overview.user?.id !== overview.user?.id) resetWorkspaceView();
      state.overview = overview;
      const source = sourceFilter.value;
      sourceFilter.replaceChildren(new Option('All sources', ''));
      for (const entry of overview.sources) {
        sourceFilter.add(new Option(SOURCE_SHORT_NAMES[entry.id] || entry.name, entry.id));
      }
      sourceFilter.value = source;
      const { stats } = state.overview;
      document.getElementById('statTotal').textContent = stats.total;
      document.getElementById('statTotalLabel').textContent = stats.total === 1 ? 'prospect' : 'prospects';
      document.getElementById('statHot').textContent = stats.hot;
      document.getElementById('statWarm').textContent = stats.warm;
      document.getElementById('statWon').textContent = stats.byStatus.won || 0;
      syncTopbarControls();
      renderInboxTabs();
      setScanButtonsBusy(liveScan.running);
    }

    let listRequest = 0;
    async function loadLeads(offset = state.offset) {
      const request = ++listRequest;
      const list = document.getElementById('leadList');
      const params = new URLSearchParams({ limit: pageSize, offset, sort: leadSort.value });
      if (state.areaRun) params.set('areaRun', state.areaRun);
      if (searchInput.value.trim()) params.set('search', searchInput.value.trim());
      if (tierFilter.value) params.set('tier', tierFilter.value);
      if (sourceFilter.value) params.set('sourceId', sourceFilter.value);
      tierFilter.classList.toggle('filtered', !!tierFilter.value);
      sourceFilter.classList.toggle('filtered', !!sourceFilter.value);
      const stages = {
        inbox: 'new', saved: 'saved', dismissed: 'dismissed',
        contacted: 'contacted,replied,won', all: 'new,saved,contacted,replied,won'
      };
      params.set('statuses', stages[state.activeTab]);
      list.setAttribute('aria-busy', 'true');
      try {
        const data = await workspaceRead('/api/leads?' + params);
        if (request !== listRequest) return;
        if (offset && !data.leads.length) return loadLeads(Math.max(0, offset - pageSize));
        const previousId = state.selectedId;
        state.leads = data.leads;
        state.offset = offset;
        const lead = state.leads.find(item => item.id === previousId) || state.leads[0];
        state.selectedId = lead?.id || null;
        const empty = !state.overview.stats.total && !hasActiveFilters() && !lead;
        document.getElementById('workbench').classList.toggle('is-empty', empty);
        document.getElementById('pageControls').hidden = !offset && !data.hasMore;
        document.getElementById('prevPage').disabled = offset === 0;
        document.getElementById('nextPage').disabled = !data.hasMore;
        document.getElementById('pageRange').textContent = (offset + 1) + ' to ' + (offset + data.total);
        syncTopbarControls();
        renderLedger();
        if (previousId !== state.selectedId) {
          list.scrollTop = 0;
          document.getElementById('inspector').scrollTop = 0;
        }
        if (lead) renderDossier(lead);
        else renderEmptyCanvas();
      } catch (error) {
        if (request === listRequest) {
          reportError(error);
          closeDetail(false);
          workbench.classList.remove('is-empty');
          document.getElementById('inspector').replaceChildren();
          document.getElementById('pageControls').hidden = true;
          list.innerHTML = '<div class="ledger-empty"><button class="btn btn-sm" onclick="hideBanner(); loadLeads()">Retry</button></div>';
        }
      } finally {
        if (request === listRequest) list.removeAttribute('aria-busy');
      }
    }

    async function refreshWorkspace() {
      await loadOverview();
      await loadLeads();
    }

    function renderLedger() {
      const el = document.getElementById('leadList');
      if (state.leads.length === 0) {
        const msg = state.areaRun
          ? 'No matching prospects in this area.'
          : hasActiveFilters()
          ? 'No matches.'
          : state.activeTab === 'inbox'
            ? 'Inbox is clear.'
            : 'Nothing here yet.';
        const reset = searchInput.value.trim() || tierFilter.value || sourceFilter.value
          ? '<button class="btn btn-sm" onclick="resetFilters();loadLeads()">Clear filters</button>' : '';
        el.innerHTML = '<div class="ledger-empty">' + msg + reset +
          (searchInput.value.trim() ? '<button class="btn btn-sm" onclick="searchAsLocation()">Search as a location</button>' : '') +
          '</div>';
        return;
      }

      el.innerHTML = state.leads.map(lead => {
        const active = lead.id === state.selectedId ? ' active' : '';
        const cleanBudget = lead.budgetText && /\\d/.test(lead.budgetText)
          ? lead.budgetText.replace(/\\s*USD$/i, '').replace(/^Around\\s+/i, '~').replace(/^Up to\\s+/i, '≤ ')
          : '';
        const budgetEl = cleanBudget
          ? '<span class="budget-inline">' + esc(cleanBudget) + '</span>'
          : '';
        const sourceShort = SOURCE_SHORT_NAMES[lead.sourceId] || lead.sourceName;
        const shortLoc = lead.contacts?.area?.query || (lead.location
          ? lead.location.split(',').slice(-2).join(',').trim().slice(0, 28)
          : '');
        const sourceLabel = shortLoc ? (sourceShort + ' · ' + shortLoc) : sourceShort;

        return '<div class="ledger-row' + active + '" role="button" tabindex="0" onclick="selectLead(\\'' + esc(lead.id) + '\\')" onkeydown="if(event.key===\\'Enter\\'||event.key===\\' \\'){event.preventDefault();selectLead(\\'' + esc(lead.id) + '\\');}">' +
          '<div class="row-score tier-' + esc(lead.tier) + '">' + lead.score + '</div>' +
          '<div class="row-body">' +
            '<h4 class="row-title">' + esc(lead.title) + '</h4>' +
            '<div class="row-foot">' +
              budgetEl +
              '<span class="row-source">' + esc(sourceLabel) + '</span>' +
            '</div>' +
          '</div>' +
        '</div>';
      }).join('');
    }

    function renderEmptyCanvas() {
      closeDetail(false);
      const configured = Boolean(state.overview?.configured);
      const totalStored = state.overview?.stats?.total ?? 0;

      if (state.areaRun) {
        document.getElementById('inspector').innerHTML =
          '<div class="empty-canvas"><h1 class="empty-heading">No matching leads in this area</h1>' +
          '<div class="empty-actions"><button class="btn" onclick="openPlaceFinder()">Find local businesses</button></div></div>';
        return;
      }
      if (!configured && !hasActiveFilters()) {
        document.getElementById('inspector').innerHTML =
          '<div class="empty-canvas">' +
            '<h1 class="empty-heading">Pick what you build</h1>' +
            '<div class="empty-actions">' +
              '<button type="button" class="btn btn-primary" onclick="openConfigModal()">Get started</button>' +
            '</div>' +
          '</div>';
        return;
      }

      if (totalStored > 0) {
        document.getElementById('inspector').innerHTML =
          '<div class="empty-canvas">' +
            '<h1 class="empty-heading">' + (hasActiveFilters() ? 'No matches' : 'All caught up') + '</h1>' +
            '<div class="empty-actions">' +
              (state.activeTab !== 'all'
                ? '<button type="button" class="btn" onclick="switchTab(\\'all\\')">View all</button>'
                : '') +
            '</div>' +
          '</div>';
        return;
      }

      document.getElementById('inspector').innerHTML =
        '<div class="empty-canvas">' +
          '<h1 class="empty-heading">No prospects yet</h1>' +
          '<div class="empty-actions"><button id="emptyScanBtn" type="button" class="btn btn-primary" onclick="openNewScanModal()">New scan</button></div>' +
        '</div>';
    }

    const workbench = document.getElementById('workbench');
    const narrowLayout = matchMedia('(max-width: 960px)');
    let listScroll = 0;
    function openDetail() {
      const pane = document.getElementById('inspector');
      if (narrowLayout.matches) {
        if (!workbench.classList.contains('show-detail')) listScroll = window.scrollY;
        workbench.classList.add('show-detail');
        window.scrollTo(0, 0);
        pane.querySelector('.list-back')?.focus({ preventScroll: true });
      } else {
        pane.classList.remove('switching');
        void pane.offsetWidth;
        pane.classList.add('switching');
      }
    }

    function closeDetail(restore = true) {
      if (!workbench.classList.contains('show-detail')) return;
      workbench.classList.remove('show-detail');
      if (restore) {
        window.scrollTo(0, listScroll);
        document.querySelector('.ledger-row.active')?.focus({ preventScroll: true });
      }
    }
    narrowLayout.addEventListener('change', () => closeDetail(false));

    function selectLead(id) {
      state.selectedId = id;
      const lead = state.leads.find(l => l.id === id);
      renderLedger();
      if (lead) {
        renderDossier(lead);
        const inspector = document.getElementById('inspector');
        inspector.scrollTop = 0;
        openDetail();
        if (!narrowLayout.matches) document.querySelector('.ledger-row.active')?.focus({ preventScroll: true });
      }
    }

    function renderDossier(lead) {
      const draft = state.drafts.get(lead.id);
      const audit = lead.audit;
      let auditSection = '';
      if (audit) {
        const secCount = [
          audit.securityHeaders?.hsts,
          audit.securityHeaders?.csp,
          audit.securityHeaders?.xFrameOptions,
          audit.securityHeaders?.xContentTypeOptions
        ].filter(Boolean).length;

        auditSection =
          '<div class="dossier-section">' +
            '<h3 class="section-heading">Site inspection</h3>' +
            '<div class="audit-strip">' +
              '<div class="audit-metric"><div class="audit-key">HTTPS</div><div class="audit-val ' + (audit.isHttps ? 'val-ok' : 'val-bad') + '">' + (audit.isHttps ? 'Yes' : 'No') + '</div></div>' +
              '<div class="audit-metric"><div class="audit-key">Mobile</div><div class="audit-val ' + (audit.hasViewport ? 'val-ok' : 'val-bad') + '">' + (audit.hasViewport ? 'Ready' : 'Missing') + '</div></div>' +
              '<div class="audit-metric"><div class="audit-key">Speed</div><div class="audit-val audit-val-mono ' + (audit.responseTimeMs > 2200 || !audit.reachable ? 'val-bad' : 'val-ok') + '">' + (audit.reachable ? audit.responseTimeMs + ' ms' : 'Down') + '</div></div>' +
              '<div class="audit-metric"><div class="audit-key">Security</div><div class="audit-val audit-val-mono ' + (secCount >= 2 ? 'val-ok' : 'val-bad') + '">' + secCount + '/4</div></div>' +
              '<div class="audit-metric"><div class="audit-key">Booking</div><div class="audit-val ' + (audit.hasBookingWidget ? 'val-ok' : 'val-bad') + '">' + (audit.hasBookingWidget ? 'Yes' : 'None') + '</div></div>' +
              '<div class="audit-metric"><div class="audit-key">Stack</div><div class="audit-val">' + esc((audit.techStack || []).join(', ') || 'Unknown') + '</div></div>' +
            '</div>' +
          '</div>';
      }

      const contacts = lead.contacts || {};
      const contactRows = [];
      if (contacts.email) {
        contactRows.push('<div class="contact-entry"><span class="contact-key">Email</span><span class="contact-val"><a href="mailto:' + esc(contacts.email) + '">' + esc(contacts.email) + '</a></span></div>');
      }
      if (contacts.phone) {
        contactRows.push('<div class="contact-entry"><span class="contact-key">Phone</span><span class="contact-val"><a href="tel:' + esc(contacts.phone) + '">' + esc(contacts.phone) + '</a></span></div>');
      }
      if (contacts.website) {
        contactRows.push('<div class="contact-entry"><span class="contact-key">Website</span><span class="contact-val"><a href="' + esc(contacts.website) + '" target="_blank" rel="noopener">' + esc(contacts.website) + '</a></span></div>');
      }
      if (contacts.contactPage) {
        contactRows.push('<div class="contact-entry"><span class="contact-key">Contact</span><span class="contact-val"><a href="' + esc(contacts.contactPage) + '" target="_blank" rel="noopener">Contact page</a></span></div>');
      }
      if (contacts.authorHandle) {
        contactRows.push('<div class="contact-entry"><span class="contact-key">Handle</span><span class="contact-val">' + esc(contacts.authorHandle) + '</span></div>');
      }
      if (contacts.area) {
        const proof = contacts.area.method === 'boundary' ? 'Inside boundary' : 'Matching address';
        contactRows.push('<div class="contact-entry"><span class="contact-key">' + proof +
          '</span><a target="_blank" rel="noopener" class="contact-val" href="https://www.openstreetmap.org/?mlat=' +
          encodeURIComponent(contacts.area.lat) + '&amp;mlon=' + encodeURIComponent(contacts.area.lon) + '">' +
          esc(contacts.area.query) + ' &nearr;</a></div>');
      }
      if (lead.location || contacts.location) {
        contactRows.push('<div class="contact-entry"><span class="contact-key">Location</span><span class="contact-val">' + esc(lead.location || contacts.location) + '</span></div>');
      }

      const filteredSignals = (lead.buyerSignals || []).filter(
        s => !/^\\d+ actionable website\\/conversion/i.test(s) && !/^Posted within last/i.test(s)
      );

      // Deduplicate skills case-insensitively and cap at 5
      const dedupSkills = [];
      const seenSkillKeys = new Set();
      for (const sk of lead.matchedSkills || []) {
        const k = sk.toLowerCase();
        if (!seenSkillKeys.has(k)) {
          seenSkillKeys.add(k);
          dedupSkills.push(sk);
        }
      }

      const validBudget = lead.budgetText && /\\d/.test(lead.budgetText) ? lead.budgetText : '';
      const reachUrl = contacts.email ? ('mailto:' + contacts.email) : (contacts.contactPage || lead.url);
      const isSaved = lead.status === 'saved';

      const stageLabel = lead.status ? (lead.status.charAt(0).toUpperCase() + lead.status.slice(1)) : 'New';
      const stageOptions = ['new', 'saved', 'contacted', 'replied', 'won'].map(st => {
        const label = st.charAt(0).toUpperCase() + st.slice(1);
        const active = lead.status === st;
        return (
          '<button type="button" class="cselect-option' + (active ? ' is-selected' : '') + '" role="option" aria-selected="' + active + '" onclick="selectLeadStage(\\'' + esc(lead.id) + '\\', \\'' + st + '\\')">' +
            '<span>' + label + '</span>' +
            '<svg class="cselect-check" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3.5 8.5 6.5 11.5 12.5 4.75" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" /></svg>' +
          '</button>'
        );
      }).join('');

      const stageDropdownHtml =
        '<div class="cselect cselect-sm cselect-align-right" id="leadStageDropdown">' +
          '<button type="button" class="cselect-trigger" aria-haspopup="listbox" aria-expanded="false" aria-label="Stage" onclick="toggleCustomSelect(\\'leadStageDropdown\\')">' +
            '<span class="cselect-label">' + esc(stageLabel) + '</span>' +
            '<svg class="cselect-chevron" viewBox="0 0 14 14" fill="none" aria-hidden="true"><path d="M3.25 5.25 7 9l3.75-3.75" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" /></svg>' +
          '</button>' +
          '<div class="cselect-menu" role="listbox">' + stageOptions + '</div>' +
        '</div>';

      document.getElementById('inspector').innerHTML =
        '<div class="dossier-inner">' +
          '<button type="button" class="btn btn-sm list-back" onclick="closeDetail()">&larr; Back to prospects</button>' +
          '<div class="dossier-header">' +
            '<div class="score-seal tier-' + esc(lead.tier) + '">' +
              '<div class="score-seal-num">' + lead.score + '</div>' +
              '<div class="score-seal-tier">' + esc(lead.tier) + '</div>' +
            '</div>' +
            '<div>' +
              '<h2 class="dossier-title">' + esc(lead.title) + '</h2>' +
              '<div class="dossier-meta">' +
                '<span>' + esc(SOURCE_SHORT_NAMES[lead.sourceId] || lead.sourceName) + '</span>' +
                (lead.url === 'https://peepers.tech' ? '' : '<a href="' + esc(lead.url) + '" target="_blank" rel="noopener">View source</a>') +
                (validBudget ? '<span class="chip chip-budget">' + esc(validBudget) + '</span>' : '') +
              '</div>' +
            '</div>' +
          '</div>' +

          '<div class="action-bar">' +
            '<div class="action-bar-left">' +
              '<button type="button" class="btn btn-primary" id="reachBtn">Copy pitch &amp; open</button>' +
              (lead.status === 'dismissed'
                ? '<button class="btn" id="restoreBtn">Restore to inbox</button>'
                : '<button class="btn" id="saveBtn">' + (isSaved ? 'Unsave' : 'Save') + '</button>' +
                  '<button class="btn btn-ghost" id="skipBtn">Skip</button>') +
            '</div>' +
            stageDropdownHtml +
          '</div>' +

          (lead.aiReason ? '<div class="ai-note">' + esc(lead.aiReason) + '</div>' : '') +

          '<div class="dossier-section">' +
            '<div class="section-header-row">' +
              '<h3 class="section-heading">Outreach pitch</h3>' +
              (state.overview.demoMode ? '' : '<button type="button" class="btn btn-ghost btn-sm" onclick="copyPitch()">Copy</button>') +
              '<button type="button" class="btn btn-ghost btn-sm" onclick="saveNotesAndPitch(\\'' + esc(lead.id) + '\\')">Save edit</button>' +
            '</div>' +
            '<div class="draft-hint" id="draftHint" role="status"></div>' +
            '<textarea id="pitchInput" aria-label="Outreach pitch" class="field-textarea pitch-editor">' + esc(draft?.pitchDraft ?? lead.pitchDraft) + '</textarea>' +
          '</div>' +

          '<div class="dossier-section">' +
            '<h3 class="section-heading">Why they fit</h3>' +
            '<ul class="findings-list">' +
              (lead.painPoints || []).slice(0, 4).map(p => '<li class="finding-item"><span class="finding-dot" aria-hidden="true"></span><span>' + esc(p) + '</span></li>').join('') +
              filteredSignals.slice(0, 4).map(s => '<li class="finding-item finding-muted"><span class="finding-dot finding-dot-signal" aria-hidden="true"></span><span>' + esc(s) + '</span></li>').join('') +
            '</ul>' +
            (dedupSkills.length ? '<div class="skill-row">' + dedupSkills.slice(0, 5).map(sk => '<span class="skill-tag">' + esc(sk) + '</span>').join('') + '</div>' : '') +
          '</div>' +

          auditSection +

          (contactRows.length ? '<div class="dossier-section"><h3 class="section-heading">Contact</h3><div class="contact-list">' + contactRows.join('') + '</div></div>' : '') +

          '<div class="dossier-section">' +
            '<details class="advanced-toggle" style="margin-top:0;"' + ((draft?.notes ?? lead.notes) ? ' open' : '') + '>' +
              '<summary>Notes</summary>' +
              '<div class="advanced-box">' +
                '<textarea id="notesInput" aria-label="Follow-up notes" class="field-textarea notes-editor" placeholder="Add follow-up notes...">' + esc(draft?.notes ?? lead.notes ?? '') + '</textarea>' +
                '<div class="editor-footer"><button type="button" class="btn btn-sm" onclick="saveNotesAndPitch(\\'' + esc(lead.id) + '\\')">Save note</button></div>' +
              '</div>' +
            '</details>' +
          '</div>' +
        '</div>';
      if (state.overview.demoMode) {
        document.getElementById('reachBtn').textContent = 'Copy pitch';
      }
      document.getElementById('reachBtn').onclick = () => reachOut(lead, reachUrl);
      const restore = document.getElementById('restoreBtn');
      if (restore) {
        restore.onclick = () => updateStatus(lead.id, 'new');
      } else {
        document.getElementById('saveBtn').onclick = () => updateStatus(lead.id, isSaved ? 'new' : 'saved');
        document.getElementById('skipBtn').onclick = () => updateStatus(lead.id, 'dismissed');
      }

      const pitch = document.getElementById('pitchInput');
      const notes = document.getElementById('notesInput');
      const hint = document.getElementById('draftHint');
      const trackChanges = () => {
        const patch = {};
        if (notes.value !== (lead.notes || '')) patch.notes = notes.value;
        if (pitch.value !== lead.pitchDraft) patch.pitchDraft = pitch.value;
        if (Object.keys(patch).length) state.drafts.set(lead.id, patch);
        else state.drafts.delete(lead.id);
        hint.textContent = state.drafts.has(lead.id) ? 'Unsaved changes' : '';
      };
      pitch.oninput = notes.oninput = trackChanges;
      trackChanges();
    }

    window.addEventListener('beforeunload', (event) => {
      if (state.drafts.size) event.preventDefault();
    });

    async function reachOut(lead, targetUrl) {
      const copied = copyPitch();
      if (state.overview.demoMode) return;
      window.open(targetUrl, '_blank', 'noopener');
      if (!await copied) return;
      if (['new', 'saved'].includes(lead.status)) {
        await updateStatus(lead.id, 'contacted');
      }
    }

    const pendingEdits = new Set();
    async function updateStatus(id, status) {
      if (pendingEdits.has(id)) return;
      const patch = state.drafts.get(id);
      if (!patch && !status) return;
      pendingEdits.add(id);
      try {
        await api('/api/leads/' + encodeURIComponent(id), {
          method: 'PATCH',
          body: JSON.stringify({ ...patch, status })
        });
        if (state.drafts.get(id) === patch) state.drafts.delete(id);
        if (status === 'dismissed') showBanner('Moved to Skipped. You can restore it there.');
        else if (status === 'new') showBanner('Moved to inbox.');
        else if (status) showBanner('Marked as ' + status + '.');
        else showBanner('Edits saved.');
        if (status) await refreshWorkspace();
        else await loadLeads();
      } catch (error) {
        reportError(error);
      } finally {
        pendingEdits.delete(id);
      }
    }

    function saveNotesAndPitch(id) {
      return updateStatus(id);
    }

    async function copyPitch() {
      const text = document.getElementById('pitchInput').value;
      try {
        await navigator.clipboard.writeText(text);
        showBanner('Pitch copied.');
        return true;
      } catch {
        showBanner('Select the pitch and copy it manually. Your browser blocked copying.', true);
        return false;
      }
    }

    const SOURCE_SHORT_NAMES = {
      'exa-buyers': 'Exa AI search',
      'local-business': 'Local businesses',
      'domain-audit': 'Target domains',
      'reddit-buyers': 'Reddit',
      'hn-buyers': 'Hacker News',
      'github-bounties': 'GitHub bounties',
      'rss-signals': 'RSS feeds'
    };

    const liveScan = {
      controller: null,
      running: false,
      startedAt: 0,
      timerId: null,
      sources: [],
      checked: 0,
      found: 0,
      filtered: 0,
      feed: []
    };

    function renderLiveScan() {
      document.getElementById('scanCheckedNum').textContent = liveScan.checked;
      document.getElementById('scanFoundNum').textContent = liveScan.found;
      document.getElementById('scanFilteredNum').textContent = liveScan.filtered;

      const totalSrc = liveScan.sources.length || 1;
      const doneCount = liveScan.sources.filter(s => s.state === 'done' || s.state === 'err').length;
      const hasActive = liveScan.sources.some(s => s.state === 'active');
      const pct = liveScan.running
        ? Math.min(95, Math.max(6, Math.round(((doneCount + (hasActive ? 0.45 : 0)) / totalSrc) * 100)))
        : 100;
      document.getElementById('scanBarFill').style.width = pct + '%';

      document.getElementById('scanSourcesList').innerHTML = liveScan.sources.map(src => {
        const cls = 'is-' + src.state;
        return '<div class="scan-src-row ' + cls + '">' +
          '<div class="scan-src-left">' +
            '<span class="src-state-dot" aria-hidden="true"></span>' +
            '<span class="scan-src-name">' + esc(SOURCE_SHORT_NAMES[src.id] || src.name) + '</span>' +
          '</div>' +
          '<span class="scan-src-detail">' + esc(src.detail) + '</span>' +
        '</div>';
      }).join('');

      document.getElementById('scanFeed').innerHTML = liveScan.feed.map(item => {
        if (item.kind === 'lead') {
          return '<button type="button" class="scan-feed-lead" onclick="openScannedLead(\\'' + esc(item.id) + '\\')">' +
            '<span class="scan-feed-score tier-' + esc(item.tier) + '">' + item.score + '</span>' +
            '<span class="scan-feed-title">' + esc(item.title) + '</span>' +
          '</button>';
        }
        return '<div class="scan-feed-log">' + esc(item.text) + '</div>';
      }).join('');
    }

    async function openScannedLead(id) {
      document.getElementById('scanModal').classList.remove('open');
      try {
        const { lead } = await api('/api/leads/' + encodeURIComponent(id));
        await showResult(lead);
      } catch (error) {
        reportError(error);
      }
    }

    async function showResult(lead) {
      if (state.areaRun !== lead.contacts?.area?.runId) setAreaScope(null);
      resetFilters();
      state.activeTab = lead.status === 'dismissed' ? 'dismissed' : 'all';
      leadSort.value = 'newest';
      state.selectedId = lead.id;
      await refreshWorkspace();
      if (state.selectedId !== lead.id) {
        state.selectedId = lead.id;
        renderLedger();
        renderDossier(lead);
      }
      document.getElementById('inspector').scrollTop = 0;
      openDetail();
    }

    function closeScanModal() {
      document.getElementById('scanModal').classList.remove('open');
    }

    function handleScanActionBtn() {
      if (liveScan.running) liveScan.controller.abort();
      else closeScanModal();
    }

    function setScanButtonsBusy(busy) {
      const topBtn = document.getElementById('scanBtn');
      if (topBtn) {
        topBtn.disabled = false;
        topBtn.textContent = busy ? 'View scan' : 'New scan';
      }
      const emptyBtn = document.getElementById('emptyScanBtn');
      if (emptyBtn) {
        emptyBtn.disabled = false;
        emptyBtn.textContent = busy ? 'View scan' : 'New scan';
      }
    }

    const scanDraft = {
      focus: '',
      selectedSourceIds: [],
      cities: [],
      categories: [],
      domains: [],
      clearFirst: false
    };

    const SCAN_SOURCE_ITEMS = [
      { id: 'exa-buyers', configKey: 'exaBuyers', label: 'Exa AI search' },
      { id: 'local-business', configKey: 'localBusiness', label: 'Local businesses' },
      { id: 'reddit-buyers', configKey: 'redditBuyers', label: 'Reddit' },
      { id: 'hn-buyers', configKey: 'hnBuyers', label: 'Hacker News' },
      { id: 'github-bounties', configKey: 'githubBounties', label: 'GitHub bounties' },
      { id: 'domain-audit', configKey: 'domainAudit', label: 'Target domains' },
      { id: 'rss-signals', configKey: 'rssSignals', label: 'RSS feeds' }
    ];

    function openNewScanModal() {
      if (state.overview?.demoMode) {
        openAuthModal('signup', 'Create a free account to run live customer scans.');
        return;
      }
      if (!state.overview?.configured) {
        openConfigModal(0);
        return;
      }
      if (liveScan.running) {
        document.getElementById('scanModal').classList.add('open');
        return;
      }
      const cfg = state.overview.config;
      const enabledIds = (state.overview.sources || [])
        .filter(s => s.enabled && (s.id !== 'exa-buyers' ||
          (state.overview.exaConfigured && state.overview.exaQuota?.allowed !== false)))
        .map(s => s.id);
      document.getElementById('newScanBody').replaceChildren();
      scanDraft.focus = '';
      scanDraft.selectedSourceIds = enabledIds.includes('local-business') ? ['local-business'] : enabledIds;
      scanDraft.cities = [...(cfg.sources.localBusiness.locations || [])];
      scanDraft.categories = cfg.sources.localBusiness.categories?.length
        ? [...cfg.sources.localBusiness.categories]
        : ['dentist', 'restaurant', 'salon'];
      scanDraft.domains = [...(cfg.sources.domainAudit.domains || [])];
      scanDraft.clearFirst = false;
      renderNewScanModal();
      document.getElementById('newScanModal').classList.add('open');
    }

    function closeNewScanModal() {
      document.getElementById('newScanModal').classList.remove('open');
    }

    function toggleScanDraftSource(sourceId) {
      const idx = scanDraft.selectedSourceIds.indexOf(sourceId);
      if (idx >= 0) scanDraft.selectedSourceIds.splice(idx, 1);
      else if (sourceId === 'local-business' || scanDraft.selectedSourceIds.includes('local-business')) {
        scanDraft.selectedSourceIds = [sourceId];
      } else scanDraft.selectedSourceIds.push(sourceId);
      renderNewScanModal();
    }

    function toggleScanDraftCity(city) {
      const idx = scanDraft.cities.findIndex(c => c.toLowerCase() === city.toLowerCase());
      if (idx >= 0) scanDraft.cities.splice(idx, 1);
      else scanDraft.cities = [city];
      renderNewScanModal();
    }

    function addScanDraftCity() {
      const input = document.getElementById('scanCityInput');
      const val = (input?.value || '').trim();
      if (!val) return;
      input.value = '';
      scanDraft.cities = [val];
      renderNewScanModal();
    }

    function clearScanDraftCities() {
      scanDraft.cities = [];
      renderNewScanModal();
    }

    function toggleScanDraftCategory(catId) {
      const idx = scanDraft.categories.indexOf(catId);
      if (idx >= 0) scanDraft.categories.splice(idx, 1);
      else scanDraft.categories.push(catId);
      renderNewScanModal();
    }

    function addScanDraftDomain() {
      const input = document.getElementById('scanDomainInput');
      const val = (input?.value || '').trim();
      if (!val) return;
      input.value = '';
      if (!scanDraft.domains.includes(val)) {
        scanDraft.domains.push(val);
      }
      renderNewScanModal();
    }

    function removeScanDraftDomain(domain) {
      const idx = scanDraft.domains.indexOf(domain);
      if (idx >= 0) scanDraft.domains.splice(idx, 1);
      renderNewScanModal();
    }

    function toggleScanClearFirst() {
      scanDraft.clearFirst = !scanDraft.clearFirst;
      renderNewScanModal();
    }

    function updateScanFocus(val) {
      scanDraft.focus = val;
    }

    function preserveInputValues(container) {
      const inputs = Array.from(container.querySelectorAll('input[id]'));
      const values = inputs.map(input => [input.id, input.value]);
      return () => {
        for (const [id, value] of values) {
          const input = document.getElementById(id);
          if (input) input.value = value;
        }
      };
    }

    function renderNewScanModal() {
      const restoreInputs = preserveInputValues(document.getElementById('newScanBody'));
      const totalStored = state.overview?.stats?.total ?? 0;

      const exaQuota = state.overview?.exaQuota;
      const sourcePills = SCAN_SOURCE_ITEMS.map(item => {
        if (item.id === 'rss-signals' && !state.overview.config.sources.rssSignals?.feeds?.length) return '';
        const isExaUnset = item.id === 'exa-buyers' && !state.overview?.exaConfigured;
        const isExaExhausted = item.id === 'exa-buyers' && exaQuota && !exaQuota.allowed;
        const disabled = isExaUnset || isExaExhausted;
        const selected = !disabled && scanDraft.selectedSourceIds.includes(item.id);
        let label = item.label;
        if (item.id === 'exa-buyers' && exaQuota) {
          label = exaQuota.allowed
            ? (item.label + ' (' + exaQuota.remainingToday + '/' + exaQuota.dailyLimit + ' today)')
            : (item.label + ' (limit reached)');
        }
        const titleAttr = isExaUnset
          ? 'disabled title="Set EXA_API_KEY in .env"'
          : isExaExhausted
            ? ('disabled title="' + esc(exaQuota.reason || 'Daily Exa limit reached') + '"')
            : ('onclick="toggleScanDraftSource(\\'' + item.id + '\\')"');
        return '<button type="button" class="toggle-pill ' + (selected ? 'selected' : '') + '" ' +
          titleAttr +
          '>' + esc(label) + '</button>';
      }).join('');

      const localSelected = scanDraft.selectedSourceIds.includes('local-business');
      let localBlock = '';
      if (localSelected) {
        const cityPool = Array.from(new Set([...scanDraft.cities, ...QUICK_CITIES]));
        const activeCitiesLower = new Set(scanDraft.cities.map(c => c.toLowerCase()));
        const cityPills = cityPool.map(city =>
          '<button type="button" class="toggle-pill ' + (activeCitiesLower.has(city.toLowerCase()) ? 'selected' : '') + '" onclick="toggleScanDraftCity(\\'' + esc(city).replace(/'/g, "\\\\'") + '\\')">' + esc(city) + '</button>'
        ).join('');

        const activeCats = new Set(scanDraft.categories);
        const catPills = BUSINESS_CATEGORIES.map(c =>
          '<button type="button" class="toggle-pill ' + (activeCats.has(c.id) ? 'selected' : '') + '" onclick="toggleScanDraftCategory(\\'' + c.id + '\\')">' + esc(c.label) + '</button>'
        ).join('');

        localBlock =
          '<div class="wizard-sublabel" style="display:flex;align-items:center;justify-content:space-between;">' +
            '<span>Location' + (scanDraft.cities.length ? (' (' + esc(scanDraft.cities.join(', ')) + ')') : '') + '</span>' +
            (scanDraft.cities.length ? '<button type="button" class="btn btn-ghost btn-sm" style="padding:2px 10px;font-size:12.5px;" onclick="clearScanDraftCities()">Clear cities</button>' : '') +
          '</div>' +
          '<div class="pill-cloud">' + cityPills + '</div>' +
          '<div class="inline-add">' +
            '<input id="scanCityInput" class="field-input" type="text" placeholder="Neighborhood, city, country" oninput="syncNewScanFooter()" onkeydown="if(event.key===\\'Enter\\'){event.preventDefault();addScanDraftCity();}" />' +
            '<button type="button" class="btn" onclick="addScanDraftCity()">Use location</button>' +
          '</div>' +
          '<div class="wizard-sublabel">Business types</div>' +
          '<div class="pill-cloud">' + catPills + '</div>';
      }

      const domainSelected = scanDraft.selectedSourceIds.includes('domain-audit');
      let domainBlock = '';
      if (domainSelected) {
        const domPills = scanDraft.domains.map(d =>
          '<button type="button" class="toggle-pill selected" onclick="removeScanDraftDomain(\\'' + esc(d).replace(/'/g, "\\\\'") + '\\')">' + esc(d) + ' <span class="toggle-pill-rm">&times;</span></button>'
        ).join('');
        domainBlock =
          '<div class="wizard-sublabel">Domains</div>' +
          (domPills ? '<div class="pill-cloud">' + domPills + '</div>' : '') +
          '<div class="inline-add">' +
            '<input id="scanDomainInput" class="field-input" type="text" placeholder="Type a domain..." oninput="syncNewScanFooter()" onkeydown="if(event.key===\\'Enter\\'){event.preventDefault();addScanDraftDomain();}" />' +
            '<button type="button" class="btn" onclick="addScanDraftDomain()">Add</button>' +
          '</div>';
      }

      const clearToggle = totalStored > 0
        ? '<div class="wizard-sublabel">Results</div>' +
          '<div class="pill-cloud">' +
            '<button type="button" class="toggle-pill ' + (scanDraft.clearFirst ? 'selected' : '') + '" onclick="toggleScanClearFirst()">Clear previous (' + totalStored + ') first</button>' +
          '</div>'
        : '';

      document.getElementById('newScanBody').innerHTML =
        '<div class="wizard-sublabel" style="margin-top:0;">Focus (optional)</div>' +
        '<input id="scanFocusInput" class="field-input wizard-input-lg" type="text" placeholder="Leave blank for profile, or type a niche..." value="' + esc(scanDraft.focus) + '" oninput="updateScanFocus(this.value)" onkeydown="if(event.key===\\'Enter\\'){event.preventDefault();confirmStartScan();}" />' +
        '<div class="wizard-sublabel">Sources</div>' +
        '<div class="pill-cloud">' + sourcePills + '</div>' +
        '<p class="place-caption">Local searches run separately from web sources. Typing a location replaces the selected area.</p>' +
        localBlock +
        domainBlock +
        clearToggle;

      restoreInputs();
      syncNewScanFooter();
    }

    function syncNewScanFooter() {
      const localSelected = scanDraft.selectedSourceIds.includes('local-business');
      const domainSelected = scanDraft.selectedSourceIds.includes('domain-audit');
      const typedCity = document.getElementById('scanCityInput')?.value?.trim() || '';
      const typedDomain = document.getElementById('scanDomainInput')?.value?.trim() || '';

      let missingHint = '';
      if (scanDraft.selectedSourceIds.length === 0) {
        missingHint = 'Pick at least one source';
      } else if (localSelected && (typedCity || scanDraft.cities.join('')).includes(';')) {
        missingHint = 'Separate place names with commas';
      } else if (localSelected && scanDraft.cities.length === 0 && !typedCity) {
        missingHint = 'Enter a location';
      } else if (localSelected && scanDraft.categories.length === 0) {
        missingHint = 'Pick a business type';
      } else if (domainSelected && scanDraft.domains.length === 0 && !typedDomain) {
        missingHint = 'Type a domain';
      }

      document.getElementById('newScanFooter').innerHTML =
        '<button type="button" class="btn btn-ghost" onclick="closeNewScanModal()">Cancel</button>' +
        '<div class="wizard-footer-right">' +
          (missingHint ? '<span class="wizard-hint">' + esc(missingHint) + '</span>' : '') +
          '<button type="button" class="btn btn-primary" ' + (missingHint ? 'disabled ' : '') + 'onclick="confirmStartScan()">Start scan</button>' +
        '</div>';
    }

    function confirmStartScan() {
      // Auto-capture any typed city/domain even if user didn't click Add first
      const pendingCity = document.getElementById('scanCityInput')?.value?.trim();
      if (pendingCity) {
        scanDraft.cities = [pendingCity];
      }
      const pendingDomain = document.getElementById('scanDomainInput')?.value?.trim();
      if (pendingDomain && !scanDraft.domains.includes(pendingDomain)) {
        scanDraft.domains.push(pendingDomain);
      }

      if (scanDraft.selectedSourceIds.length === 0) return;
      if (scanDraft.selectedSourceIds.includes('local-business') && (scanDraft.cities.length === 0 || scanDraft.categories.length === 0)) {
        renderNewScanModal();
        return;
      }
      if (scanDraft.selectedSourceIds.includes('domain-audit') && scanDraft.domains.length === 0) {
        renderNewScanModal();
        return;
      }

      if (scanDraft.selectedSourceIds.includes('local-business') && scanDraft.cities.some(city => city.includes(';'))) {
        syncNewScanFooter();
        document.getElementById('scanCityInput')?.focus();
        return;
      }
      if (scanDraft.clearFirst && !confirm('Delete all prospects and scan history before starting? This cannot be undone.')) return;
      const opts = {
        sources: [...scanDraft.selectedSourceIds],
        focus: scanDraft.focus.trim(),
        cities: [...scanDraft.cities],
        categories: [...scanDraft.categories],
        domains: [...scanDraft.domains],
        clearFirst: scanDraft.clearFirst
      };
      closeNewScanModal();
      triggerScan(opts);
    }

    async function triggerScan(scanOptions) {
      if (!state.overview?.configured) {
        openConfigModal(0);
        return;
      }

      let selectedIds = scanOptions?.sources?.length
        ? scanOptions.sources
        : (state.overview.sources || []).filter(s => s.enabled).map(s => s.id);

      const localOnly = selectedIds.includes('local-business');
      if (localOnly) selectedIds = ['local-business'];
      const areaLabel = (scanOptions?.cities || state.overview.config?.sources?.localBusiness?.locations || []).join(' / ');
      if (selectedIds.length === 0) {
        showBanner('Pick at least one source before scanning.', true);
        openNewScanModal();
        return;
      }

      if (liveScan.running) return;
      hideBanner();

      liveScan.controller = new AbortController();
      liveScan.running = true;
      syncTopbarControls();
      document.getElementById('hideScanBtn').classList.remove('is-hidden');
      liveScan.startedAt = Date.now();
      liveScan.checked = 0;
      liveScan.found = 0;
      liveScan.filtered = 0;
      liveScan.feed = [];
      liveScan.sources = selectedIds.map(id => {
        const meta = (state.overview.sources || []).find(s => s.id === id);
        return { id, name: meta?.name || id, state: 'pending', detail: 'Waiting' };
      });

      const dot = document.getElementById('scanPulseDot');
      dot.className = 'pulse-dot';
      document.getElementById('scanHeading').textContent = 'Scanning';
      document.getElementById('scanTimer').textContent = '0.0s';
      const actionBtn = document.getElementById('scanStopBtn');
      actionBtn.textContent = 'Stop';
      actionBtn.className = 'btn btn-sm';

      setScanButtonsBusy(true);
      renderLiveScan();
      document.getElementById('scanModal').classList.add('open');

      liveScan.timerId = setInterval(() => {
        const secs = ((Date.now() - liveScan.startedAt) / 1000).toFixed(1);
        document.getElementById('scanTimer').textContent = secs + 's';
      }, 100);

      const streamParams = new URLSearchParams();
      streamParams.set('sources', selectedIds.join(','));
      if (scanOptions?.focus) streamParams.set('focus', scanOptions.focus);
      if (selectedIds.includes('local-business')) {
        if (scanOptions?.cities?.length) streamParams.set('cities', scanOptions.cities.join(';'));
        if (scanOptions?.categories?.length) streamParams.set('categories', scanOptions.categories.join(','));
      }
      if (selectedIds.includes('domain-audit') && scanOptions?.domains?.length) {
        streamParams.set('domains', scanOptions.domains.join(','));
      }
      if (scanOptions?.clearFirst) streamParams.set('clear', 'true');

      const signal = liveScan.controller.signal;
      let summary;
      function receive(ev) {
        if (ev.type === 'scan_start') {
          closeDetail(false);
          setAreaScope(localOnly ? ev.runId : null, areaLabel);
          if (localOnly) {
            placeInput.value = areaLabel;
            if (scanOptions?.categories?.length === 1) placeCategory.value = scanOptions.categories[0];
            resetFilters();
            state.activeTab = 'all';
            state.selectedId = null;
            state.leads = [];
            listRequest++;
            renderInboxTabs();
            renderLedger();
            renderEmptyCanvas();
            syncTopbarControls();
          }
          if (scanOptions?.clearFirst) {
            state.drafts.clear();
            state.leads = [];
            state.selectedId = null;
            renderLedger();
            renderEmptyCanvas();
          }
          liveScan.sources = ev.sources.map(s => ({ id: s.id, name: s.name, state: 'pending', detail: 'Waiting' }));
        } else if (ev.type === 'source_start') {
          const row = liveScan.sources.find(s => s.id === ev.sourceId);
          if (row) {
            row.state = 'active';
            row.detail = 'Connecting...';
          }
        } else if (ev.type === 'source_log') {
          const row = liveScan.sources.find(s => s.id === ev.sourceId);
          if (row && row.state === 'active') {
            row.detail = ev.message;
          }
          liveScan.feed.unshift({ kind: 'log', text: ev.message });
          if (liveScan.feed.length > 24) liveScan.feed.pop();
        } else if (ev.type === 'lead_found') {
          liveScan.checked += 1;
          liveScan.found += 1;
          liveScan.feed.unshift({
            kind: 'lead',
            id: ev.lead.id,
            score: ev.lead.score,
            tier: ev.lead.tier,
            title: ev.lead.title
          });
          if (liveScan.feed.length > 24) liveScan.feed.pop();
        } else if (ev.type === 'lead_rejected') {
          liveScan.checked += 1;
          liveScan.filtered += 1;
        } else if (ev.type === 'source_done') {
          const row = liveScan.sources.find(s => s.id === ev.metrics.sourceId);
          if (row) {
            row.state = ev.metrics.error ? 'err' : 'done';
            row.detail = ev.metrics.error
              ? ev.metrics.error
              : ev.metrics.fetched + ' checked, ' + ev.metrics.qualified + ' found';
          }
        } else if (ev.type === 'scan_done') {
          summary = ev.summary;
          liveScan.checked = summary.totalFetched;
          liveScan.found = summary.totalQualified;
          liveScan.filtered = summary.totalRejected;
        } else if (ev.type === 'scan_error') {
          throw new Error(ev.message);
        }
        renderLiveScan();
      }

      let heading = 'Scan stopped';
      try {
        const response = await fetch('/api/scan/stream?' + streamParams, { signal });
        if (!response.ok) {
          const details = await response.json().catch(() => ({}));
          if (details.authRequired) {
            closeScanModal();
            openAuthModal('login', details.error);
          }
          throw new Error(details.error || 'Scan failed (HTTP ' + response.status + ')');
        }
        const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
        let pending = '';
        while (!summary) {
          const { done, value } = await reader.read();
          if (done) throw new Error('Connection lost. Check saved prospects before retrying.');
          const frames = (pending + value).split('\\n\\n');
          pending = frames.pop();
          for (const frame of frames) {
            if (frame.startsWith('data:')) receive(JSON.parse(frame.slice(5)));
          }
        }
        heading = summary.newLeads + ' new, ' + summary.updatedLeads + ' updated';
        dot.className = 'pulse-dot is-done';
        if (localOnly) {
          const issue = summary.sources.find(source => source.error)?.error;
          if (issue) {
            heading = 'Location search failed';
            dot.className = 'pulse-dot is-error';
            liveScan.feed.unshift({ kind: 'log', text: issue });
            showBanner(issue, true);
          } else if (!summary.totalQualified) {
            heading = summary.totalFetched ? 'No matches passed your profile filters' : 'No verified businesses found';
          }
        } else if (summary.newLeads && document.getElementById('scanModal').classList.contains('open')) {
          resetFilters();
          state.activeTab = 'inbox';
          leadSort.value = 'newest';
          state.selectedId = null;
        }
      } catch (error) {
        dot.className = signal.aborted ? 'pulse-dot is-done' : 'pulse-dot is-error';
        if (!signal.aborted) {
          heading = 'Scan failed';
          liveScan.feed.unshift({ kind: 'log', text: error.message });
        }
      } finally {
        clearInterval(liveScan.timerId);
        liveScan.running = false;
        liveScan.controller = null;
        document.getElementById('hideScanBtn').classList.add('is-hidden');
        document.getElementById('scanHeading').textContent = heading;
        actionBtn.textContent = summary?.totalQualified ? 'View prospects' : 'Close';
        actionBtn.className = 'btn btn-primary btn-sm';
        setScanButtonsBusy(false);
        renderLiveScan();
        if (!document.getElementById('scanModal').classList.contains('open')) {
          showBanner(heading, !summary && !signal.aborted);
        }
        await refreshWorkspace().catch(reportError);
      }
    }

    function closeAllCustomSelects(exceptId) {
      document.querySelectorAll('.cselect.is-open').forEach(el => {
        if (exceptId && el.id === exceptId) return;
        el.classList.remove('is-open');
        const btn = el.querySelector('.cselect-trigger');
        if (btn) btn.setAttribute('aria-expanded', 'false');
      });
    }

    function toggleCustomSelect(id) {
      const root = document.getElementById(id);
      if (!root) return;
      const willOpen = !root.classList.contains('is-open');
      closeAllCustomSelects(id);
      document.querySelectorAll('details.export-menu[open]').forEach(d => d.removeAttribute('open'));
      const rect = root.getBoundingClientRect();
      const below = innerHeight - rect.bottom;
      const up = below < 265 && rect.top > below;
      root.classList.toggle('opens-up', up);
      const menu = root.querySelector('.cselect-menu');
      menu.style.maxHeight = Math.max(96, Math.min(360, (up ? rect.top : below) - 20)) + 'px';
      root.classList.toggle('is-open', willOpen);
      const trigger = root.querySelector('.cselect-trigger');
      if (trigger) trigger.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
    }

    function selectAuditCategory(value, label) {
      const input = document.getElementById('auditCategorySelect');
      const labelEl = document.getElementById('auditCategoryLabel');
      const root = document.getElementById('auditCategoryDropdown');
      if (input) input.value = value;
      if (labelEl) labelEl.textContent = label;
      if (root) {
        root.querySelectorAll('.cselect-option').forEach(opt => {
          const match = (opt.getAttribute('data-value') || '') === value;
          opt.classList.toggle('is-selected', match);
          opt.setAttribute('aria-selected', match ? 'true' : 'false');
        });
      }
      closeAllCustomSelects();
      root?.querySelector('.cselect-trigger')?.focus();
    }

    function selectLeadStage(leadId, status) {
      closeAllCustomSelects();
      updateStatus(leadId, status);
    }

    document.addEventListener('click', (e) => {
      if (!e.target.closest('.cselect')) {
        closeAllCustomSelects();
      }
      if (!e.target.closest('details.export-menu')) {
        document.querySelectorAll('details.export-menu[open]').forEach(d => d.removeAttribute('open'));
      }
    });

    document.addEventListener('keydown', (e) => {
      const openSelect = document.querySelector('.cselect.is-open');
      if (!openSelect) {
        if (e.target.matches('.cselect-trigger') && ['ArrowDown', 'ArrowUp'].includes(e.key)) {
          e.preventDefault();
          const root = e.target.closest('.cselect');
          toggleCustomSelect(root.id);
          (root.querySelector('.is-selected') || root.querySelector('.cselect-option'))?.focus();
        }
        return;
      }
      if (e.key === 'Tab') { closeAllCustomSelects(); return; }
      const options = Array.from(openSelect.querySelectorAll('.cselect-option'));
      if (e.key === 'Escape') {
        e.preventDefault();
        const trigger = openSelect.querySelector('.cselect-trigger');
        closeAllCustomSelects();
        if (trigger) trigger.focus();
        return;
      }
      if (e.key === 'Home' || e.key === 'End') {
        e.preventDefault();
        options.at(e.key === 'Home' ? 0 : -1)?.focus();
      }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const currentIdx = options.indexOf(document.activeElement);
        const selectedIdx = options.findIndex(o => o.classList.contains('is-selected'));
        const startIdx = currentIdx >= 0 ? currentIdx : (selectedIdx >= 0 ? selectedIdx : -1);
        const nextIdx = e.key === 'ArrowDown'
          ? (startIdx + 1) % options.length
          : (startIdx - 1 + options.length) % options.length;
        options[nextIdx]?.focus();
      }
    });

    document.getElementById('scanBtn').addEventListener('click', openNewScanModal);

    let auditInFlight = false;
    document.getElementById('quickAuditForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      if (auditInFlight) return;
      const url = document.getElementById('auditUrlInput').value.trim();
      const businessCategory = document.getElementById('auditCategorySelect').value || undefined;
      if (!url) return;
      auditInFlight = true;
      const btn = document.getElementById('auditSubmitBtn');
      btn.disabled = true;
      btn.textContent = 'Inspecting...';
      try {
        const res = await api('/api/audit', {
          method: 'POST',
          body: JSON.stringify({ url, businessCategory, saveToDb: true })
        });
        if (res.lead) {
          setAreaScope(null);
          if (res.demoMode) {
            state.selectedId = res.lead.id;
            renderDossier(res.lead);
            openDetail();
            showBanner(res.lead.title + ' — score ' + res.lead.score + ' (sign up free to save leads).');
          } else {
            state.selectedId = res.lead.id;
            showBanner(res.lead.title + ' — score ' + res.lead.score + '.');
            await showResult(res.lead);
          }
        } else {
          showBanner(res.qualification?.rejectionReason || 'No matching issues found.');
        }
      } catch (err) {
        showBanner(err.message, true);
      } finally {
        auditInFlight = false;
        btn.disabled = false;
        btn.textContent = 'Inspect';
      }
    });

    function openConfigModal(initialStep = 0, localPreset = null) {
      if (state.overview?.demoMode) {
        openAuthModal('signup', 'Create a free account to customize your profile.');
        return;
      }
      document.getElementById('profileError').textContent = '';
      const cfg = JSON.parse(JSON.stringify(state.overview.config));
      const configured = Boolean(state.overview?.configured);
      if (cfg.profile.name === 'Your Name / Studio') cfg.profile.name = '';
      cfg.sources.rssSignals ??= { enabled: false, feeds: [], maxAgeDays: 7 };
      if (!configured) {
        cfg.sources.localBusiness.locations = [];
        cfg.sources.localBusiness.enabled = false;
      }
      state.localPreset = localPreset;
      if (localPreset) {
        cfg.sources.localBusiness.enabled = true;
        cfg.sources.localBusiness.locations = [localPreset.location];
        cfg.sources.localBusiness.categories = [localPreset.category];
      }
      if (cfg.sources.localBusiness.enabled && cfg.sources.localBusiness.locations.length) {
        for (const source of WIZARD_SOURCES) {
          if (source.key !== 'localBusiness' && cfg.sources[source.key]) cfg.sources[source.key].enabled = false;
        }
      }
      document.getElementById('wizardBody').replaceChildren();
      state.draftConfig = cfg;
      state.wizardHasChoice = configured;
      state.wizardStep = initialStep;
      renderWizard();
      document.getElementById('configModal').classList.add('open');
    }

    function closeConfigModal() {
      document.getElementById('configModal').classList.remove('open');
    }

    document.getElementById('newScanModal').addEventListener('click', (e) => {
      if (e.target === e.currentTarget) closeNewScanModal();
    });
    document.getElementById('scanModal').addEventListener('click', (e) => {
      if (e.target === e.currentTarget) closeScanModal();
    });
    document.getElementById('configModal').addEventListener('click', (e) => {
      if (e.target === e.currentTarget) closeConfigModal();
    });
    document.addEventListener('click', (e) => {
      const clearMenu = document.getElementById('clearMenu');
      const exportMenu = document.getElementById('exportMenu');
      if (clearMenu && !clearMenu.contains(e.target)) clearMenu.removeAttribute('open');
      if (exportMenu && !exportMenu.contains(e.target)) exportMenu.removeAttribute('open');
    });

    document.addEventListener('keydown', (e) => {
      if (e.defaultPrevented) return;
      if (e.key === 'Tab') {
        const modal = document.querySelector('.modal-backdrop.open');
        if (!modal) return;
        const controls = [...modal.querySelectorAll('button:enabled, input:enabled, select:enabled, textarea:enabled, summary, a[href]')]
          .filter(el => el.getClientRects().length > 0);
        const first = controls[0];
        const last = controls.at(-1);
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 's' && e.target.matches('#pitchInput, #notesInput')) {
        e.preventDefault();
        saveNotesAndPitch(state.selectedId);
      }
      if (e.key === 'Escape') {
        if (!document.querySelector('.modal-backdrop.open, details.export-menu[open]')) closeDetail();
        closeAuthModal();
        closePlaceFinder();
        closeNewScanModal();
        closeConfigModal();
        closeScanModal();
        closeMenus();
      }
    });

    function goWizardStep(step) {
      if (step > 0 && !state.wizardHasChoice) return;
      document.getElementById('profileError').textContent = '';
      if (step > state.wizardStep) {
        if (!addFeed()) return;
        if (state.draftConfig.sources.rssSignals.enabled && !state.draftConfig.sources.rssSignals.feeds.length && state.wizardStep === 2) {
          document.getElementById('profileError').textContent = 'Add a feed or turn off RSS feeds.';
          return;
        }
        const pendingCity = document.getElementById('customCityInput')?.value.trim();
        const pendingDomain = document.getElementById('customDomainInput')?.value.trim();
        if (document.getElementById('customSkillInput')?.value.trim()) addCustomSkill();
        const sources = state.draftConfig.sources;
        if (pendingCity) sources.localBusiness.locations = [pendingCity];
        if (state.wizardStep === 2 && sources.localBusiness.enabled) {
          const local = sources.localBusiness;
          if (!local.locations.length || !local.categories.length || local.locations.some(place => place.includes(';'))) {
            document.getElementById('profileError').textContent = 'Choose a business type and enter a location using commas.';
            return;
          }
        }
        if (pendingDomain && !sources.domainAudit.domains.includes(pendingDomain)) {
          sources.domainAudit.domains.push(pendingDomain);
        }
      }
      state.wizardStep = Math.max(0, Math.min(3, step));
      renderWizard();
    }

    function applyPreset(presetId) {
      const preset = state.overview.presets.find(p => p.id === presetId);
      if (!preset || !state.draftConfig) return;
      state.wizardHasChoice = true;
      state.draftConfig.profile.preset = preset.id;
      state.draftConfig.profile.expertise = preset.expertise;
      state.draftConfig.profile.offerSummary = preset.offerSummary;
      state.draftConfig.profile.skills = [...preset.skills];
      state.draftConfig.profile.includeKeywords = [...preset.includeKeywords];
      state.draftConfig.profile.targetAuditCategories = [...preset.targetAuditCategories];
      if (!state.localPreset) state.draftConfig.sources.localBusiness.categories = preset.recommendedBusinessCategories.slice(0, 3);
      state.draftConfig.sources.redditBuyers.subreddits = [...preset.recommendedSubreddits];
      state.draftConfig.sources.hnBuyers.queries = [...preset.recommendedHnQueries];
      state.draftConfig.sources.githubBounties.languages = [...preset.recommendedGithubLanguages];
      renderWizard();
    }

    function toggleSkill(skill) {
      const list = state.draftConfig.profile.skills;
      const idx = list.findIndex(s => s.toLowerCase() === skill.toLowerCase());
      if (idx >= 0) list.splice(idx, 1);
      else list.push(skill);
      renderWizard();
    }

    function addCustomSkill() {
      const input = document.getElementById('customSkillInput');
      const val = (input?.value || '').trim();
      if (!val) return;
      input.value = '';
      if (!state.draftConfig.profile.skills.some(s => s.toLowerCase() === val.toLowerCase())) {
        state.draftConfig.profile.skills.push(val);
      }
      if (!state.draftConfig.profile.includeKeywords.some(k => k.toLowerCase() === val.toLowerCase())) {
        state.draftConfig.profile.includeKeywords.push(val.toLowerCase());
      }
      renderWizard();
    }

    function addFeed() {
      const input = document.getElementById('feedUrl');
      const value = input?.value.trim();
      if (!value) return true;
      let url;
      try {
        url = new URL(value);
        if (!['http:', 'https:'].includes(url.protocol)) throw new Error();
      } catch {
        document.getElementById('profileError').textContent = 'Enter a full RSS or Atom URL starting with https:// or http://.';
        input.focus();
        return false;
      }
      const feeds = state.draftConfig.sources.rssSignals.feeds;
      if (!feeds.some(feed => feed.url === url.href)) {
        feeds.push({ name: url.hostname, url: url.href, auditLinks: false });
      }
      document.getElementById('profileError').textContent = '';
      input.value = '';
      return true;
    }

    function removeFeed(index) {
      state.draftConfig.sources.rssSignals.feeds.splice(index, 1);
      renderWizard();
    }

    function toggleSource(key) {
      const sources = state.draftConfig.sources;
      sources[key].enabled = !sources[key].enabled;
      if (sources[key].enabled && key === 'localBusiness') {
        for (const source of WIZARD_SOURCES) {
          if (source.key !== key && sources[source.key]) sources[source.key].enabled = false;
        }
      } else if (sources[key].enabled) sources.localBusiness.enabled = false;
      renderWizard();
    }

    function toggleCategory(catId) {
      const list = state.draftConfig.sources.localBusiness.categories;
      const idx = list.indexOf(catId);
      if (idx >= 0) list.splice(idx, 1);
      else list.push(catId);
      renderWizard();
    }

    function toggleCity(city) {
      const list = state.draftConfig.sources.localBusiness.locations;
      const idx = list.findIndex(c => c.toLowerCase() === city.toLowerCase());
      if (idx >= 0) list.splice(idx, 1);
      else state.draftConfig.sources.localBusiness.locations = [city];
      renderWizard();
    }

    function addCustomCity() {
      const input = document.getElementById('customCityInput');
      const val = (input?.value || '').trim();
      if (!val) return;
      input.value = '';
      state.draftConfig.sources.localBusiness.locations = [val];
      renderWizard();
    }

    function addCustomDomain() {
      const input = document.getElementById('customDomainInput');
      const val = (input?.value || '').trim();
      if (!val) return;
      input.value = '';
      if (!state.draftConfig.sources.domainAudit.domains.includes(val)) {
        state.draftConfig.sources.domainAudit.domains.push(val);
      }
      renderWizard();
    }

    function removeDomain(domain) {
      const list = state.draftConfig.sources.domainAudit.domains;
      const idx = list.indexOf(domain);
      if (idx >= 0) list.splice(idx, 1);
      renderWizard();
    }

    function updateDraftName(val) {
      state.draftConfig.profile.name = val;
    }

    function updateDraftOffer(val) {
      state.draftConfig.profile.offerSummary = val;
    }

    function renderWizard() {
      const cfg = state.draftConfig;
      const step = state.wizardStep;

      document.getElementById('wizardStepCount').textContent = (step + 1) + ' / 4';
      document.getElementById('wizardProgress').innerHTML = [0, 1, 2, 3].map(i =>
        '<button type="button" class="step-bar-seg ' + (i < step ? 'done' : i === step ? 'active' : '') + '" aria-label="Step ' + (i + 1) + '" onclick="goWizardStep(' + i + ')"></button>'
      ).join('');

      const body = document.getElementById('wizardBody');
      const restoreInputs = preserveInputValues(body);
      const footer = document.getElementById('wizardFooter');

      if (step === 0) {
        const tiles = state.overview.presets.map(p => {
          const selected = state.wizardHasChoice && cfg.profile.preset === p.id ? ' selected' : '';
          const label = PRESET_SHORT_LABELS[p.id] || p.label;
          return '<button type="button" class="choice-tile' + selected + '" onclick="applyPreset(\\'' + esc(p.id) + '\\')">' + esc(label) + '</button>';
        }).join('');

        body.innerHTML =
          '<h2 id="wizardQuestion" class="wizard-question">What do you build?</h2>' +
          '<div class="choice-grid">' + tiles + '</div>';
      } else if (step === 1) {
        const preset = state.overview.presets.find(p => p.id === cfg.profile.preset);
        const pool = Array.from(new Set([
          ...(preset?.skills || []),
          ...(EXTRA_SKILLS_BY_PRESET[cfg.profile.preset] || []),
          ...(cfg.profile.skills || [])
        ]));
        const selectedSet = new Set((cfg.profile.skills || []).map(s => s.toLowerCase()));
        const pills = pool.map(sk =>
          '<button type="button" class="toggle-pill ' + (selectedSet.has(sk.toLowerCase()) ? 'selected' : '') + '" onclick="toggleSkill(\\'' + esc(sk).replace(/'/g, "\\\\'") + '\\')">' + esc(sk) + '</button>'
        ).join('');

        body.innerHTML =
          '<h2 id="wizardQuestion" class="wizard-question">Pick your skills</h2>' +
          '<div class="pill-cloud">' + pills + '</div>' +
          '<div class="inline-add">' +
            '<input id="customSkillInput" class="field-input" type="text" placeholder="Add another skill..." onkeydown="if(event.key===\\'Enter\\'){event.preventDefault();addCustomSkill();}" />' +
            '<button type="button" class="btn" onclick="addCustomSkill()">Add</button>' +
          '</div>';
      } else if (step === 2) {
        const sourcePills = WIZARD_SOURCES.map(src => {
          const isExaUnset = src.key === 'exaBuyers' && !state.overview?.exaConfigured;
          const active = cfg.sources[src.key]?.enabled && !isExaUnset;
          return '<button type="button" class="toggle-pill ' + (active ? 'selected' : '') + '" ' +
            (isExaUnset ? 'disabled title="Set EXA_API_KEY in .env to enable"' : 'onclick="toggleSource(\\'' + src.key + '\\')"') +
            '>' + esc(src.label) + '</button>';
        }).join('');

        let localBlock = '';
        if (cfg.sources.localBusiness.enabled) {
          const activeCats = new Set(cfg.sources.localBusiness.categories || []);
          const catPills = BUSINESS_CATEGORIES.map(c =>
            '<button type="button" class="toggle-pill ' + (activeCats.has(c.id) ? 'selected' : '') + '" onclick="toggleCategory(\\'' + c.id + '\\')">' + esc(c.label) + '</button>'
          ).join('');

          const activeCities = cfg.sources.localBusiness.locations || [];
          const cityPool = Array.from(new Set([...activeCities, ...QUICK_CITIES]));
          const activeCityLower = new Set(activeCities.map(c => c.toLowerCase()));
          const cityPills = cityPool.map(city =>
            '<button type="button" class="toggle-pill ' + (activeCityLower.has(city.toLowerCase()) ? 'selected' : '') + '" onclick="toggleCity(\\'' + esc(city).replace(/'/g, "\\\\'") + '\\')">' + esc(city) + '</button>'
          ).join('');

          localBlock =
            '<div class="wizard-sublabel">Business types</div>' +
            '<div class="pill-cloud">' + catPills + '</div>' +
            '<div class="wizard-sublabel">Location</div>' +
            '<div class="pill-cloud">' + cityPills + '</div>' +
            '<div class="inline-add">' +
              '<input id="customCityInput" class="field-input" type="text" placeholder="Neighborhood, city, country" onkeydown="if(event.key===\\'Enter\\'){event.preventDefault();addCustomCity();}" />' +
              '<button type="button" class="btn" onclick="addCustomCity()">Use location</button>' +
            '</div>';
        }

        let domainBlock = '';
        if (cfg.sources.domainAudit.enabled) {
          const domPills = (cfg.sources.domainAudit.domains || []).map(d =>
            '<button type="button" class="toggle-pill selected" onclick="removeDomain(\\'' + esc(d).replace(/'/g, "\\\\'") + '\\')">' + esc(d) + ' <span class="toggle-pill-rm">&times;</span></button>'
          ).join('');
          domainBlock =
            '<div class="wizard-sublabel">Domains to inspect</div>' +
            (domPills ? '<div class="pill-cloud">' + domPills + '</div>' : '') +
            '<div class="inline-add">' +
              '<input id="customDomainInput" class="field-input" type="text" placeholder="Add domain..." onkeydown="if(event.key===\\'Enter\\'){event.preventDefault();addCustomDomain();}" />' +
              '<button type="button" class="btn" onclick="addCustomDomain()">Add</button>' +
            '</div>';
        }

        const rss = cfg.sources.rssSignals;
        const feedBlock = rss.enabled
          ? '<label class="wizard-sublabel" for="feedUrl">RSS or Atom feeds</label>' +
            '<div class="pill-cloud">' + rss.feeds.map((feed, index) =>
              '<button type="button" class="toggle-pill selected" onclick="removeFeed(' + index + ')">' +
                esc(feed.url) + ' &times;</button>'
            ).join('') + '</div>' +
            '<div class="inline-add">' +
              '<input id="feedUrl" class="field-input" type="url" placeholder="https://example.com/feed" onkeydown="if(event.key===\\'Enter\\'){event.preventDefault();if(addFeed())renderWizard();}" />' +
              '<button type="button" class="btn" onclick="if(addFeed())renderWizard()">Add</button>' +
            '</div>' : '';

        body.innerHTML =
          '<h2 id="wizardQuestion" class="wizard-question">Where should we look?</h2>' +
          '<div class="pill-cloud">' + sourcePills + '</div>' +
          '<p class="place-caption">Local searches run separately from web sources. Typing a location replaces the selected area.</p>' +
        localBlock +
          domainBlock +
          feedBlock;
      } else {
        const enabledCount = WIZARD_SOURCES.filter(
          s => cfg.sources[s.key]?.enabled && (s.key !== 'exaBuyers' || state.overview?.exaConfigured)
        ).length;
        const presetLabel = PRESET_SHORT_LABELS[cfg.profile.preset] || cfg.profile.expertise;
        const skillCount = (cfg.profile.skills || []).length;
        const cities = (cfg.sources.localBusiness.locations || []).join(', ');

        body.innerHTML =
          '<h2 id="wizardQuestion" class="wizard-question">What name signs your drafts?</h2>' +
          '<input id="wizardNameInput" class="field-input wizard-input-lg" type="text" placeholder="Your name or studio (optional)" value="' + esc(cfg.profile.name || '') + '" oninput="updateDraftName(this.value)" onkeydown="if(event.key===\\'Enter\\'){event.preventDefault();saveWizard(false);}" />' +
          '<div class="summary-strip">' +
            '<span class="summary-pill">' + esc(presetLabel) + '</span>' +
            '<span class="summary-pill">' + skillCount + ' skill' + (skillCount === 1 ? '' : 's') + '</span>' +
            '<span class="summary-pill">' + enabledCount + ' source' + (enabledCount === 1 ? '' : 's') + '</span>' +
            (cfg.sources.localBusiness.enabled && cities ? '<span class="summary-pill">' + esc(cities) + '</span>' : '') +
          '</div>' +
          '<details class="advanced-toggle">' +
            '<summary>Edit pitch line</summary>' +
            '<div class="advanced-box">' +
              '<textarea class="field-textarea" rows="3" oninput="updateDraftOffer(this.value)">' + esc(cfg.profile.offerSummary || '') + '</textarea>' +
            '</div>' +
          '</details>';
      }

      restoreInputs();
      const backBtn = step > 0
        ? '<button type="button" class="btn btn-ghost" onclick="goWizardStep(' + (step - 1) + ')">Back</button>'
        : '<span></span>';

      const canContinue = step > 0 || state.wizardHasChoice;
      const rightBtns = step < 3
        ? '<button type="button" class="btn btn-primary" ' + (canContinue ? '' : 'disabled ') + 'onclick="goWizardStep(' + (step + 1) + ')">Continue</button>'
        : '<button type="button" class="btn" onclick="saveWizard(false)">Save</button>' +
          '<button type="button" class="btn btn-primary" onclick="saveWizard(true)">Save and scan</button>';

      footer.innerHTML = backBtn + '<div class="wizard-footer-right">' + rightBtns + '</div>';
    }

    let savingProfile = false;
    async function saveWizard(runAfter) {
      if (savingProfile) return;
      savingProfile = true;
      const errorBox = document.getElementById('profileError');
      errorBox.textContent = '';
      try {
        await persistProfile(runAfter);
      } catch (error) {
        if (document.getElementById('configModal').classList.contains('open')) {
          errorBox.textContent = error.message;
        } else reportError(error);
      } finally {
        savingProfile = false;
      }
    }

    async function persistProfile(runAfter) {
      const cfg = state.draftConfig;
      cfg.profile.name = (cfg.profile.name || '').trim() || 'Developer';
      await api('/api/config', { method: 'PUT', body: JSON.stringify(cfg) });
      closeConfigModal();
      await loadOverview();
      if (state.leads.length === 0) renderEmptyCanvas();
      if (runAfter) {
        await triggerScan();
      } else {
        showBanner('Profile saved.');
      }
    }

    document.getElementById('configBtn').addEventListener('click', () => openConfigModal(0));

    const themeButton = document.getElementById('themeBtn');
    function applyTheme(theme) {
      document.documentElement.setAttribute('data-theme', theme);
      const label = theme === 'dark' ? 'Light' : 'Dark';
      const path = theme === 'dark'
        ? '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>'
        : '<path d="M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z"/>';
      themeButton.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + path + '</svg>';
      themeButton.title = 'Switch to ' + label.toLowerCase() + ' mode';
      themeButton.setAttribute('aria-label', themeButton.title);
    }
    themeButton.addEventListener('click', () => {
      const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      const update = () => applyTheme(next);
      if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        document.startViewTransition(update);
      } else update();
      try { localStorage.setItem('peepers-theme', next); } catch {}
    });
    let savedTheme;
    try { savedTheme = localStorage.getItem('peepers-theme'); } catch {}
    applyTheme(savedTheme === 'dark' ? 'dark' : 'light');

    let searchTimer;
    document.getElementById('searchInput').addEventListener('input', () => {
      clearTimeout(searchTimer);
      listRequest++;
      searchTimer = setTimeout(() => loadLeads(0), 220);
    });
    for (const filter of [tierFilter, sourceFilter, leadSort]) {
      filter.addEventListener('change', () => {
        clearTimeout(searchTimer);
        loadLeads(0);
      });
    }

    let authMode = 'signup';
    function setAuthMode(mode) {
      authMode = mode === 'login' ? 'login' : 'signup';
      document.getElementById('authHeading').textContent = authMode === 'signup' ? 'Create free account' : 'Sign in';
      document.getElementById('authSubmitBtn').textContent = authMode === 'signup' ? 'Create free account' : 'Sign in';
      document.getElementById('authTabSignup').classList.toggle('active', authMode === 'signup');
      document.getElementById('authTabLogin').classList.toggle('active', authMode === 'login');
      document.getElementById('authPasswordInput').autocomplete = authMode === 'signup' ? 'new-password' : 'current-password';
      document.getElementById('authNameWrap').classList.toggle('is-hidden', authMode !== 'signup');
      const msg = document.getElementById('authMsg');
      msg.className = 'auth-msg';
      msg.textContent = '';
    }

    function openAuthModal(mode = 'signup', note = '') {
      pendingLocalSearch = null;
      setAuthMode(mode);
      if (note) {
        const msg = document.getElementById('authMsg');
        msg.textContent = note;
        msg.className = 'auth-msg visible';
      }
      document.getElementById('authModal').classList.add('open');
      setTimeout(() => document.getElementById('authEmailInput')?.focus(), 40);
    }

    function closeAuthModal() {
      document.getElementById('authModal').classList.remove('open');
    }

    document.getElementById('authForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = document.getElementById('authSubmitBtn');
      const msg = document.getElementById('authMsg');
      const email = document.getElementById('authEmailInput').value.trim();
      const password = document.getElementById('authPasswordInput').value;
      const name = document.getElementById('authNameInput').value.trim();

      btn.disabled = true;
      msg.className = 'auth-msg';
      try {
        const endpoint = authMode === 'signup' ? '/api/auth/signup' : '/api/auth/login';
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(authMode === 'signup' ? { email, password, name } : { email, password })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Authentication failed');

        if (data.needsEmailConfirmation) {
          setAuthMode('login');
          msg.textContent = data.message || 'Check your email to confirm your account, then sign in.';
          msg.className = 'auth-msg visible';
          return;
        }

        closeAuthModal();
        document.getElementById('authForm').reset();
        resetWorkspaceView();
        await loadOverview();
        await loadLeads();
        showBanner('Signed in as ' + (data.user?.email || email) + '.');
        const pending = pendingLocalSearch;
        pendingLocalSearch = null;
        if (!state.overview?.configured) {
          openConfigModal(0, pending);
        } else if (pending) {
          placeInput.value = pending.location;
          placeCategory.value = pending.category;
          openPlaceFinder();
          placeForm.requestSubmit();
        }
      } catch (err) {
        msg.textContent = err.message || 'Authentication failed';
        msg.className = 'auth-msg visible is-error';
      } finally {
        btn.disabled = false;
      }
    });

    function resetWorkspaceView() {
      closeDetail(false);
      setAreaScope(null);
      clearPlaceResults();
      listRequest++;
      state.selectedId = null;
      state.activeTab = 'inbox';
      state.drafts.clear();
      state.leads = [];
      resetFilters();
      document.getElementById('inspector').replaceChildren();
      document.getElementById('leadList').replaceChildren();
    }

    async function logoutAccount() {
      closeMenus();
      if (liveScan.running) {
        showBanner('Stop the active scan before signing out.');
        return;
      }
      if (state.drafts.size && !confirm('Discard unsaved edits and sign out?')) return;
      await api('/api/auth/logout', { method: 'POST' });
      resetWorkspaceView();
      await loadOverview();
      await loadLeads();
      showBanner('Signed out.');
    }

    async function consumeAuthRedirectHash() {
      const hash = window.location.hash || '';
      if (!hash.includes('access_token=')) return;
      const params = new URLSearchParams(hash.replace(/^#/, ''));
      const accessToken = params.get('access_token');
      const refreshToken = params.get('refresh_token') || undefined;
      if (!accessToken) return;
      try {
        await api('/api/auth/session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ accessToken, refreshToken })
        });
      } finally {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      }
    }

    (async () => {
      await consumeAuthRedirectHash();
      await loadOverview();
      if (!state.overview.demoMode) {
        try {
          const scope = JSON.parse(sessionStorage.getItem(scopeKey()) || 'null');
          if (scope?.runId && scope.label) {
            setAreaScope(scope.runId, scope.label);
            state.activeTab = 'all';
            renderInboxTabs();
          }
        } catch {}
      }
      await loadLeads();
      const params = new URLSearchParams(window.location.search);
      const authIntent = params.get('auth');
      if (!authIntent && (params.has('location') || params.has('finder'))) {
        const location = (params.get('location') || '').trim();
        const category = params.get('category');
        if (BUSINESS_CATEGORIES.some(c => c.id === category)) placeCategory.value = category;
        placeInput.value = location;
        openPlaceFinder();
        if (location) placeForm.requestSubmit();
      }
      if (state.overview?.demoMode && (authIntent === 'login' || authIntent === 'signup')) {
        openAuthModal(authIntent);
      }
    })().catch(error => {
      reportError(error);
      document.getElementById('inspector').innerHTML =
        '<div class="empty-canvas"><button class="btn btn-primary" onclick="location.reload()">Retry</button></div>';
    });
  </script>
</body>
</html>`;
}
