---
description: Generate Playwright specs and page objects from an approved plan
---

Generate tests from the approved plan in this conversation.

- Follow `.github/copilot-instructions.md`.
- Reuse existing pages in `src/pages`, clients in `src/api/clients` and fixtures in `fixtures/`. Add new page objects only when needed.
- Verify every locator against the live page with the Playwright MCP server before using it.
- Put specs in `tests/web` or `tests/api`. Do not edit `src/core`, `fixtures/`, `config/` or `playwright.config.ts`; if a change there is needed, describe it and ask for approval.
- Run `npm run validate` and the new specs, then report results.
