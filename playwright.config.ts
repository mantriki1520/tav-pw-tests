import { defineConfig, devices, type Project } from '@playwright/test';
import { storageStatePath } from './src/core/auth/authManager';
import { getConfig } from './src/core/config';

const cfg = getConfig();
const isCI = Boolean(process.env.CI);
const [defaultRole = 'user'] = cfg.auth.roles;
const storageState = cfg.auth.enabled ? storageStatePath(defaultRole) : undefined;
const dependencies = cfg.auth.enabled ? ['auth-setup'] : [];

const webProjects: Project[] = [
  { name: 'chromium', use: { ...devices['Desktop Chrome'], storageState }, dependencies },
  ...(cfg.crossBrowser
    ? [
        { name: 'firefox', use: { ...devices['Desktop Firefox'], storageState }, dependencies },
        { name: 'webkit', use: { ...devices['Desktop Safari'], storageState }, dependencies },
        { name: 'mobile-chrome', use: { ...devices['Pixel 7'], storageState }, dependencies },
        { name: 'mobile-safari', use: { ...devices['iPhone 14'], storageState }, dependencies },
      ]
    : []),
].map((project) => ({ ...project, testMatch: 'web/**/*.spec.ts' }));

export default defineConfig({
  testDir: './tests',
  outputDir: 'test-results',
  fullyParallel: true,
  forbidOnly: isCI,
  retries: cfg.retries ?? (isCI ? 2 : 0),
  workers: cfg.workers ?? (isCI ? 4 : undefined),
  timeout: 30_000,
  expect: { timeout: 5_000 },
  reporter: [
    isCI ? ['github'] : ['list'],
    ['html', { open: 'never' }],
    ['allure-playwright', { resultsDir: 'allure-results' }],
    ['junit', { outputFile: 'reports/junit.xml' }],
    ['./src/core/reporting/summaryReporter.ts'],
  ],
  use: {
    baseURL: cfg.baseUrl,
    headless: cfg.headless,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    actionTimeout: 10_000,
    navigationTimeout: 20_000,
  },
  projects: [
    ...(cfg.auth.enabled ? [{ name: 'auth-setup', testMatch: 'setup/*.setup.ts' }] : []),
    ...webProjects,
    { name: 'api', testMatch: 'api/**/*.spec.ts' },
    { name: 'unit', testMatch: 'unit/**/*.spec.ts' },
  ],
});
