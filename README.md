# Tav-Pw-tests

Enterprise Playwright + TypeScript framework: core library, page objects, typed API clients, secure config, reporting and an AI-assisted workflow.

## Quick start

```bash
npm ci
npx playwright install chromium
cp .env.example .env            # set TEST_ENV and any credentials
npm test                        # all projects
npm run test:smoke              # @smoke only
npm run validate                # typecheck + lint + format check
```

Demo targets: `https://demo.playwright.dev/todomvc` (UI) and `https://jsonplaceholder.typicode.com` (API). Point each environment at your own system in [config/environments.ts](config/environments.ts).

## Architecture

```mermaid
flowchart TB
  T[tests: web, api, unit, setup] --> F[fixtures]
  F --> C[src/core: config, logger, security, auth, locators, reporting]
  F --> P[src/pages: POM + components]
  F --> A[src/api: ApiClient, clients, zod schemas]
  F --> D[src/test-data]
  C --> R[Reports: HTML, Allure, JUnit, execution-summary.json]
  R --> AI[ai: failure analyzer + Copilot prompts + Playwright MCP]
  CI[GitHub Actions, Azure DevOps, Jenkins] --> T
```

| Path                                         | Purpose                                                                                            |
| -------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `config/`                                    | Per-environment settings (dev, qa, uat, prod)                                                      |
| `src/core/config`                            | Zod-validated config; shell/CI vars > `.env.<TEST_ENV>` > `.env`                                   |
| `src/core/security`                          | Secret provider interface (env now, vault pluggable) and log/report masking                        |
| `src/core/auth`                              | Storage-state paths per env and role, credentials from secrets                                     |
| `src/core/locators`                          | `resolveWithFallback`: ordered fallback locators; usage is logged for review, never auto-rewritten |
| `src/core/reporting`                         | `step()` helper and summary reporter with failure categorisation                                   |
| `src/pages`                                  | Page objects: locators and actions only                                                            |
| `src/api`                                    | `ApiClient` (APIRequestContext) with schema validation, masked call log, read-only guard           |
| `fixtures/`                                  | `test.extend` fixtures: `appConfig`, `logger`, `apiClient`, `postsClient`, `todoPage`, `testData`  |
| `tests/`                                     | `web`, `api`, `unit` (framework self-tests), `setup` (auth)                                        |
| `ai/`, `.github/prompts`, `.vscode/mcp.json` | AI workflow                                                                                        |

## Conventions

- Import `test`/`expect` from `fixtures/`. No `expect` in page objects. No XPath, `waitForTimeout`, `any` or `console.log`; ESLint enforces these.
- Environments: `TEST_ENV=qa npm test` (or `npm run test:qa`). `prod` is forced read-only; state-changing API calls are blocked.
- Cross-browser and mobile emulation: `CROSS_BROWSER=true`.

## Secrets

Never commit `.env*` (only `.env.example`). Credentials follow `<ROLE>_USERNAME` / `<ROLE>_PASSWORD`; `API_TOKEN` adds a bearer header. Values read through `secrets`, or any env var ending in `PASSWORD`, `TOKEN`, `SECRET`, `API_KEY`, are masked in logs, API call attachments and failure summaries. For a vault, implement `SecretProvider` and call `secrets.useProvider(...)`.

## Authentication and session reuse

Set `AUTH_ENABLED=true`, `AUTH_LOGIN_URL`, `AUTH_ROLES` and the role credentials. An `auth-setup` project logs in once per role (via `LoginPage`) and saves `.auth/<env>-<role>.json`; web projects then reuse the first role's storage state. `LoginPage` uses generic label/button locators; adapt it to your login screen.

## Reporting

- HTML: `npm run report`. Allure: `npm run report:allure` (needs Java). JUnit: `reports/junit.xml`.
- `reports/execution-summary.json`: totals, failures with category (network, api, locator, assertion, timeout), flaky and slowest tests.
- Trace, screenshot and video are kept on failure; API calls are attached as `api-calls.json`.

## AI-assisted workflow

Plan, Generate, Execute, Analyze, Heal using prompts in `.github/prompts` (`/plan-tests`, `/generate-tests`, `/analyze-failures`, `/review-code`) and the Playwright MCP server in `.vscode/mcp.json`. `npm run analyze:failures` writes `reports/failure-analysis.md`. AI may change specs and pages on a branch; changes to core, fixtures or config need explicit human approval.

## CI/CD

[.github/workflows/playwright.yml](.github/workflows/playwright.yml) (sharded, artifacts, failure analysis), [azure-pipelines.yml](azure-pipelines.yml) and [Jenkinsfile](Jenkinsfile) all run `validate` then the tests and publish results.

## Extending

- Mobile / real devices: add Appium or a device-cloud project and utilities under `src/mobile` (not implemented yet).
- Database: add a client under `src/db` behind a fixture (not implemented yet).
- Multi-project: split `src/core` into a workspace package when a second test project appears.
