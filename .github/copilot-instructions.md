# Framework conventions (Playwright + TypeScript)

Architecture: `src/core` (config, logger, security, auth, locators, reporting), `src/pages` (POM), `src/api` (clients + zod schemas), `src/test-data`, `fixtures/`, `tests/{web,api,unit,setup}`, `ai/`.

## Review rules

- Locators: `getByRole` > `getByLabel` > `getByPlaceholder` > `getByText` > `getByTestId`. No XPath, no `page.$()`, `page.$$()` or `waitForSelector()`.
- No `waitForTimeout`/`setTimeout`. Use web-first assertions (`await expect(locator).toBeVisible()`). Every Playwright call and `expect` is awaited.
- No `expect()` in `src/pages`. Pages hold locators and actions; specs hold assertions.
- Specs import `test`/`expect` from `fixtures/`, never from `@playwright/test` directly. Share setup via fixtures, not repeated `beforeEach`.
- No `any`, `@ts-ignore`, `@ts-expect-error`, `test.only`, `page.pause()` or `console.log` (use the logger).
- No hardcoded secrets or URLs. Config comes from `src/core/config`; secrets from `src/core/security/secrets`.
- Tests must be independent and runnable in any order and in parallel.
- API calls go through `ApiClient`/typed clients with a zod schema.

## Agentic workflow (human in the loop)

Plan, Generate, Execute, Analyze, Heal. Prompts live in `.github/prompts/`. AI may propose and apply changes to specs and pages on a branch. Any change under `src/core`, `fixtures/`, `playwright.config.ts` or `config/` requires explicit human approval before it is applied.
