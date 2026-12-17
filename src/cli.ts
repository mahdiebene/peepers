#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { Command } from 'commander';
import type { ExpertisePresetId, LeadStatus, LeadTier } from './types.js';
import { DEFAULT_CONFIG_FILENAME, loadConfig, saveConfig } from './config/loader.js';
import { buildConfigFromPreset, EXPERTISE_PRESETS, listPresets } from './config/presets.js';
import { auditSingleWebsiteAsLead, runCustomerScan } from './core/engine.js';
import { exportLeadsAsCsv, exportLeadsAsJson, exportLeadsAsMarkdown } from './exporters/index.js';
import { startDashboardServer } from './server/app.js';
import { PeepersDatabase } from './storage/database.js';
import { loadDotEnv } from './utils/env.js';

loadDotEnv();

const program = new Command();

program
  .name('peepers')
  .description(
    'Free, open-source potential customer finder & website opportunity auditor for developers (zero job boards).'
  )
  .version('0.1.0');

program
  .command('presets')
  .description('List built-in developer expertise presets')
  .action(() => {
    console.log('\nBuilt-in Developer Expertise Presets:\n');
    for (const preset of listPresets()) {
      console.log(`  ${preset.id.padEnd(18)} ${preset.label}`);
      console.log(`  ${''.padEnd(18)} ${preset.tagline}`);
      console.log(`  ${''.padEnd(18)} Skills: ${preset.skills.join(', ')}\n`);
    }
  });

program
  .command('init')
  .description('Create a peepers.config.yaml tailored to your area of expertise')
  .option(
    '-p, --preset <id>',
    'Expertise preset (web-dev, ecommerce, mobile-app, ai-automation, seo-performance, security-devops, saas-mvp)',
    'web-dev'
  )
  .option('-c, --city <city>', 'Target city/region for local SMB discovery', 'Austin, Texas')
  .option('-n, --name <name>', 'Your name or studio name for outreach drafts', 'Your Name / Studio')
  .option('-o, --output <path>', 'Config output file path', DEFAULT_CONFIG_FILENAME)
  .action((opts) => {
    const presetKey = opts.preset as Exclude<ExpertisePresetId, 'custom'>;
    if (!(presetKey in EXPERTISE_PRESETS)) {
      console.error(
        `Unknown preset "${opts.preset}". Run "peepers presets" to see valid presets.`
      );
      process.exit(1);
    }
    const config = buildConfigFromPreset(presetKey, {
      name: opts.name,
      locations: opts.city.split(';').map((s: string) => s.trim()).filter(Boolean)
    });
    const outPath = path.resolve(process.cwd(), opts.output);
    saveConfig(config, outPath);
    console.log(`Created ${outPath} using preset "${presetKey}" (${config.profile.expertise}).`);
    console.log('Next steps:');
    console.log('  1. Review/customize peepers.config.yaml');
    console.log('  2. Run "peepers scan" to discover potential customers');
    console.log('  3. Run "peepers dashboard" to manage leads & outreach pitches');
  });

program
  .command('scan')
  .description('Scan enabled free sources to discover and score potential customers')
  .option('-c, --config <path>', 'Path to peepers.config.yaml')
  .option(
    '-s, --sources <ids>',
    'Comma-separated source IDs (exa-buyers,local-business,domain-audit,reddit-buyers,hn-buyers,github-bounties,rss-signals)'
  )
  .option('--no-notify', 'Skip sending webhook/Discord/Slack/Telegram alerts')
  .option('-e, --export <format>', 'Also export scan results (csv, json, md)')
  .option('-o, --out <file>', 'Output path when --export is set')
  .action(async (opts) => {
    const { config, configPath, usedFallback } = loadConfig(opts.config);
    console.log(
      `Peepers Scan • Expertise: ${config.profile.expertise}${usedFallback ? ' (default web-dev preset — run "peepers init" to customize)' : ` (${path.basename(configPath)})`}`
    );

    const db = await PeepersDatabase.open(config.storage.dbPath);
    try {
      const onlySources = opts.sources
        ? String(opts.sources)
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        : undefined;

      const summary = await runCustomerScan({
        config,
        db,
        onlySources,
        notify: opts.notify !== false,
        logger: (msg) => console.log(`  ${msg}`)
      });

      console.log('\nScan Summary:');
      console.log(`  Fetched candidates:       ${summary.totalFetched}`);
      console.log(`  Qualified customers:      ${summary.totalQualified} (${summary.newLeads} new, ${summary.updatedLeads} updated)`);
      console.log(`  Filtered non-customers:   ${summary.totalRejected}`);
      if (summary.notifiedCount > 0) {
        console.log(`  Alerts delivered:         ${summary.notifiedCount}`);
      }

      if (summary.leads.length > 0) {
        console.log('\nTop Potential Customers:');
        for (const lead of summary.leads.slice(0, 12)) {
          const contact = lead.contacts.email || lead.contacts.phone || lead.contacts.authorHandle || '';
          console.log(
            `  [${String(lead.score).padStart(3)}/100 ${lead.tier.toUpperCase().padEnd(4)}] ${lead.title}`
          );
          console.log(
            `             ${lead.sourceName} | ${lead.painPoints.slice(0, 2).join('; ')}${contact ? ` | ${contact}` : ''}`
          );
          console.log(`             ${lead.url}`);
        }
      } else {
        console.log('\nNo new leads met your minimum score threshold in this run.');
      }

      if (opts.export) {
        const fmt = String(opts.export).toLowerCase();
        const content =
          fmt === 'json'
            ? exportLeadsAsJson(summary.leads)
            : fmt === 'md' || fmt === 'markdown'
              ? exportLeadsAsMarkdown(summary.leads, `Peepers Scan — ${config.profile.expertise}`)
              : exportLeadsAsCsv(summary.leads);
        const defaultName = `peepers-export.${fmt === 'markdown' ? 'md' : fmt}`;
        const outFile = path.resolve(process.cwd(), opts.out ?? defaultName);
        fs.writeFileSync(outFile, content, 'utf8');
        console.log(`\nExported ${summary.leads.length} lead(s) to ${outFile}`);
      }
    } finally {
      db.close();
    }
  });

program
  .command('audit <url>')
  .description('Run an instant live website opportunity audit on any prospect URL')
  .option('-c, --config <path>', 'Path to peepers.config.yaml')
  .option('--category <category>', 'Optional business category (dentist, restaurant, boutique, etc.)')
  .option('--save', 'Save qualified prospect directly into the local SQLite CRM', false)
  .action(async (url, opts) => {
    const { config } = loadConfig(opts.config);
    const db = opts.save ? await PeepersDatabase.open(config.storage.dbPath) : undefined;
    try {
      console.log(`Auditing ${url} against expertise: ${config.profile.expertise}...\n`);
      const { audit, qualification, lead } = await auditSingleWebsiteAsLead(url, config, db, {
        businessCategory: opts.category,
        saveToDb: Boolean(opts.save)
      });

      console.log(`URL:            ${audit.finalUrl}`);
      console.log(`Reachable:      ${audit.reachable ? `Yes (HTTP ${audit.httpStatus}, ${audit.responseTimeMs}ms)` : `No (${audit.error})`}`);
      console.log(`HTTPS:          ${audit.isHttps ? 'Yes' : 'NO — insecure HTTP'}`);
      console.log(`Mobile Ready:   ${audit.hasViewport ? 'Yes' : 'NO — missing viewport'}`);
      console.log(`Tech Stack:     ${audit.techStack.join(', ') || 'Unknown / Custom'}`);
      console.log(`Public Email:   ${audit.contacts.email ?? 'None found on homepage'}`);
      console.log(`Public Phone:   ${audit.contacts.phone ?? 'None found on homepage'}`);
      console.log(`Lead Score:     ${qualification.score}/100 (${qualification.accepted ? qualification.tier.toUpperCase() : 'NOT QUALIFIED'})`);

      if (audit.issues.length > 0) {
        console.log('\nDetected Opportunity Gaps:');
        for (const issue of audit.issues) {
          console.log(`  - [${issue.severity.toUpperCase()}] ${issue.label}: ${issue.detail}`);
        }
      }

      if (qualification.pitchDraft) {
        console.log('\nDraft Outreach Pitch:\n');
        console.log(qualification.pitchDraft);
      } else if (qualification.rejectionReason) {
        console.log(`\nNote: ${qualification.rejectionReason}`);
      }

      if (opts.save && lead) {
        console.log(`\nSaved prospect "${lead.title}" to CRM (${config.storage.dbPath}).`);
      }
    } finally {
      db?.close();
    }
  });

program
  .command('list')
  .description('List stored potential customers from your local CRM database')
  .option('-c, --config <path>', 'Path to peepers.config.yaml')
  .option('--status <status>', 'Filter by status (new, saved, contacted, replied, won, dismissed, all)', 'all')
  .option('--tier <tier>', 'Filter by tier (hot, warm, cold, all)', 'all')
  .option('--min-score <n>', 'Minimum score filter')
  .option('-l, --limit <n>', 'Maximum rows to print', '25')
  .action(async (opts) => {
    const { config } = loadConfig(opts.config);
    const db = await PeepersDatabase.open(config.storage.dbPath);
    try {
      const leads = db.listLeads({
        status: opts.status as LeadStatus | 'all',
        tier: opts.tier as LeadTier | 'all',
        minScore: opts.minScore ? Number(opts.minScore) : undefined,
        limit: Number(opts.limit) || 25
      });

      if (leads.length === 0) {
        console.log('No leads found matching those filters. Run "peepers scan" first.');
        return;
      }

      console.log(`\nShowing ${leads.length} potential customer(s):\n`);
      for (const lead of leads) {
        const contact = lead.contacts.email || lead.contacts.phone || lead.contacts.authorHandle || 'see link';
        console.log(
          `[${String(lead.score).padStart(3)}] (${lead.status.padEnd(9)}) ${lead.title} — ${lead.sourceName}`
        );
        console.log(`      Contact: ${contact} | ${lead.summary}`);
        console.log(`      URL: ${lead.url}\n`);
      }
    } finally {
      db.close();
    }
  });

program
  .command('export')
  .description('Export saved potential customers to CSV, JSON, or Markdown digest')
  .option('-c, --config <path>', 'Path to peepers.config.yaml')
  .option('-f, --format <fmt>', 'Format: csv, json, or md', 'csv')
  .option('-o, --out <file>', 'Output file path')
  .option('--status <status>', 'Filter by CRM status', 'all')
  .option('--min-score <n>', 'Minimum score')
  .action(async (opts) => {
    const { config } = loadConfig(opts.config);
    const db = await PeepersDatabase.open(config.storage.dbPath);
    try {
      const leads = db.listLeads({
        status: opts.status as LeadStatus | 'all',
        minScore: opts.minScore ? Number(opts.minScore) : undefined,
        limit: Number.MAX_SAFE_INTEGER
      });
      const fmt = String(opts.format).toLowerCase();
      const content =
        fmt === 'json'
          ? exportLeadsAsJson(leads)
          : fmt === 'md' || fmt === 'markdown'
            ? exportLeadsAsMarkdown(leads, `Peepers Customers — ${config.profile.expertise}`)
            : exportLeadsAsCsv(leads);

      if (opts.out) {
        const target = path.resolve(process.cwd(), opts.out);
        fs.writeFileSync(target, content, 'utf8');
        console.log(`Exported ${leads.length} potential customer(s) to ${target}`);
      } else {
        process.stdout.write(content + '\n');
      }
    } finally {
      db.close();
    }
  });

program
  .command('dashboard')
  .description('Launch the interactive Web Dashboard & Mini-CRM')
  .option('-c, --config <path>', 'Path to peepers.config.yaml')
  .option('-p, --port <port>', 'Port number', process.env.PORT || '4173')
  .option('-H, --host <host>', 'Bind host', process.env.HOST || (process.env.RENDER ? '0.0.0.0' : '127.0.0.1'))
  .action(async (opts) => {
    const { config, configPath, usedFallback } = loadConfig(opts.config);
    const db = await PeepersDatabase.open(config.storage.dbPath);
    const port = Number(opts.port) || Number(process.env.PORT) || 4173;
    const { url, server } = await startDashboardServer({
      config,
      configPath,
      configured: !usedFallback,
      db,
      port,
      host: opts.host
    });

    console.log(`\nPeepers Mini-CRM Dashboard is live at ${url}`);
    console.log(`Expertise profile: ${config.profile.expertise}`);
    console.log(`Database:          ${path.resolve(process.cwd(), config.storage.dbPath)}`);
    console.log('Press Ctrl+C to stop.\n');

    const shutdown = () => {
      server.close(() => {
        db.close();
        process.exit(0);
      });
    };
    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  });

program
  .command('watch')
  .description('Run scheduled customer discovery scans continuously (ideal for Docker or self-hosting)')
  .option('-c, --config <path>', 'Path to peepers.config.yaml')
  .option('-i, --interval <minutes>', 'Minutes between scans')
  .action(async (opts) => {
    const { config } = loadConfig(opts.config);
    const intervalMinutes = Number(opts.interval) || config.schedule.intervalMinutes || 360;
    const db = await PeepersDatabase.open(config.storage.dbPath);

    const execute = async () => {
      console.log(`\n[${new Date().toISOString()}] Starting scheduled customer scan...`);
      try {
        const summary = await runCustomerScan({
          config,
          db,
          logger: (msg) => console.log(`  ${msg}`)
        });
        console.log(
          `[${new Date().toISOString()}] Finished: ${summary.newLeads} new customer(s), ${summary.notifiedCount} alerted.`
        );
      } catch (err) {
        console.error('Scheduled scan error:', err);
      }
    };

    await execute();
    console.log(`Next scan in ${intervalMinutes} minute(s). Press Ctrl+C to stop.`);
    const timer = setInterval(execute, intervalMinutes * 60 * 1000);

    const shutdown = () => {
      clearInterval(timer);
      db.close();
      process.exit(0);
    };
    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  });

program.parseAsync(process.argv).catch((err) => {
  console.error('Peepers error:', err instanceof Error ? err.message : err);
  process.exit(1);
});
