import dotenv from 'dotenv';
import fs from 'node:fs';
import { z } from 'zod';
import { environments, type EnvName } from '../../../config/environments';
import { ConfigError } from '../errors';
import { registerSecretsFromEnv } from '../security/masker';
import type { LogLevel } from '../logger/logger';

const schema = z.object({
  TEST_ENV: z.enum(['dev', 'qa', 'uat', 'prod']).default('qa'),
  BASE_URL: z.url().optional(),
  API_BASE_URL: z.url().optional(),
  HEADLESS: z.enum(['true', 'false']).default('true'),
  CROSS_BROWSER: z.enum(['true', 'false']).default('false'),
  READ_ONLY: z.enum(['true', 'false']).default('false'),
  AUTH_ENABLED: z.enum(['true', 'false']).default('false'),
  AUTH_LOGIN_URL: z.string().optional(),
  AUTH_ROLES: z.string().default('user'),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
  WORKERS: z.coerce.number().int().positive().optional(),
  RETRIES: z.coerce.number().int().min(0).optional(),
});

export interface AppConfig {
  env: EnvName;
  baseUrl: string;
  apiBaseUrl: string;
  readOnly: boolean;
  headless: boolean;
  crossBrowser: boolean;
  logLevel: LogLevel;
  workers?: number;
  retries?: number;
  auth: { enabled: boolean; loginUrl?: string; roles: string[] };
}

/** Pure and side-effect free so it can be unit tested. Empty values are treated as unset. */
export function loadConfig(raw: NodeJS.ProcessEnv = process.env): AppConfig {
  const cleaned = Object.fromEntries(
    Object.entries(raw).filter(([, value]) => value !== undefined && value !== ''),
  );
  const parsed = schema.safeParse(cleaned);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((issue) => `${issue.path.join('.') || '(root)'}: ${issue.message}`)
      .join('; ');
    throw new ConfigError(`Invalid configuration: ${issues}`);
  }
  const p = parsed.data;
  const defaults = environments[p.TEST_ENV];
  return {
    env: p.TEST_ENV,
    baseUrl: p.BASE_URL ?? defaults.baseUrl,
    apiBaseUrl: p.API_BASE_URL ?? defaults.apiBaseUrl,
    readOnly: defaults.readOnly || p.READ_ONLY === 'true',
    headless: p.HEADLESS === 'true',
    crossBrowser: p.CROSS_BROWSER === 'true',
    logLevel: p.LOG_LEVEL,
    workers: p.WORKERS,
    retries: p.RETRIES,
    auth: {
      enabled: p.AUTH_ENABLED === 'true',
      loginUrl: p.AUTH_LOGIN_URL,
      roles: p.AUTH_ROLES.split(',')
        .map((role) => role.trim())
        .filter(Boolean),
    },
  };
}

function loadDotenvFiles(): void {
  const base = fs.existsSync('.env') ? dotenv.parse(fs.readFileSync('.env')) : {};
  const envName = process.env.TEST_ENV ?? base.TEST_ENV ?? 'qa';
  dotenv.config({ path: `.env.${envName}`, quiet: true });
  dotenv.config({ path: '.env', quiet: true });
  registerSecretsFromEnv();
}

let cached: AppConfig | undefined;

export function getConfig(): AppConfig {
  if (!cached) {
    loadDotenvFiles();
    cached = loadConfig();
  }
  return cached;
}
