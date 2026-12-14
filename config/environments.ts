export type EnvName = 'dev' | 'qa' | 'uat' | 'prod';

export interface EnvironmentSettings {
  baseUrl: string;
  apiBaseUrl: string;
  /** When true the framework refuses state-changing API calls. */
  readOnly: boolean;
}

// Public demo targets are used as placeholders; point each environment at the real system.
const DEMO_UI = 'https://demo.playwright.dev';
const DEMO_API = 'https://jsonplaceholder.typicode.com';

export const environments: Record<EnvName, EnvironmentSettings> = {
  dev: { baseUrl: DEMO_UI, apiBaseUrl: DEMO_API, readOnly: false },
  qa: { baseUrl: DEMO_UI, apiBaseUrl: DEMO_API, readOnly: false },
  uat: { baseUrl: DEMO_UI, apiBaseUrl: DEMO_API, readOnly: false },
  prod: { baseUrl: DEMO_UI, apiBaseUrl: DEMO_API, readOnly: true },
};
