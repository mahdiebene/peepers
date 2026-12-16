import fs from 'node:fs';
import path from 'node:path';
import yaml from 'js-yaml';
import type { ExpertisePresetId, PeepersConfig } from '../types.js';
import { buildConfigFromPreset, EXPERTISE_PRESETS } from './presets.js';

export const DEFAULT_CONFIG_FILENAME = 'peepers.config.yaml';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function deepMerge<T>(base: T, override: unknown): T {
  if (!isRecord(base) || !isRecord(override)) {
    return (override === undefined ? base : override) as T;
  }
  const output: Record<string, unknown> = { ...base };
  for (const [key, value] of Object.entries(override)) {
    if (value === undefined) continue;
    if (isRecord(value) && isRecord(output[key])) {
      output[key] = deepMerge(output[key], value);
    } else {
      output[key] = value;
    }
  }
  return output as T;
}

export function resolveConfigPath(explicitPath?: string, cwd = process.cwd()): string {
  if (explicitPath) {
    return path.resolve(cwd, explicitPath);
  }
  if (process.env.PEEPERS_CONFIG_PATH) {
    return path.resolve(cwd, process.env.PEEPERS_CONFIG_PATH);
  }
  const localYaml = path.resolve(cwd, DEFAULT_CONFIG_FILENAME);
  if (fs.existsSync(localYaml)) return localYaml;
  const localYml = path.resolve(cwd, 'peepers.config.yml');
  if (fs.existsSync(localYml)) return localYml;
  return localYaml;
}

export function loadConfig(explicitPath?: string, cwd = process.cwd()): {
  config: PeepersConfig;
  configPath: string;
  usedFallback: boolean;
} {
  const configPath = resolveConfigPath(explicitPath, cwd);
  if (!fs.existsSync(configPath)) {
    const fallback = buildConfigFromPreset('web-dev');
    if (process.env.PEEPERS_DB_PATH) {
      fallback.storage.dbPath = process.env.PEEPERS_DB_PATH;
    }
    return {
      config: fallback,
      configPath,
      usedFallback: true
    };
  }

  const rawText = fs.readFileSync(configPath, 'utf8');
  const parsed = yaml.load(rawText);
  if (!isRecord(parsed)) {
    throw new Error(`Invalid configuration in ${configPath}: expected a YAML mapping.`);
  }

  const presetCandidate = isRecord(parsed.profile) ? parsed.profile.preset : undefined;
  const presetId: Exclude<ExpertisePresetId, 'custom'> =
    typeof presetCandidate === 'string' && presetCandidate in EXPERTISE_PRESETS
      ? (presetCandidate as Exclude<ExpertisePresetId, 'custom'>)
      : 'web-dev';

  const base = buildConfigFromPreset(presetId);
  const merged = deepMerge(base, parsed);

  if (process.env.PEEPERS_DB_PATH) {
    merged.storage.dbPath = process.env.PEEPERS_DB_PATH;
  }

  return {
    config: merged,
    configPath,
    usedFallback: false
  };
}

export function saveConfig(config: PeepersConfig, targetPath: string): void {
  const dir = path.dirname(targetPath);
  fs.mkdirSync(dir, { recursive: true });
  const header = [
    '# Peepers Configuration — Purely Potential Customers for Developers',
    '# Docs & presets: https://github.com/mahdiebene/peepers',
    ''
  ].join('\n');
  const content = header + yaml.dump(config, { lineWidth: 100, noRefs: true });
  fs.writeFileSync(targetPath, content, 'utf8');
}
