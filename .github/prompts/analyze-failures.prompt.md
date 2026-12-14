---
description: Analyze test failures and propose fixes (root cause first)
---

Analyze the latest run.

1. Run `npm run analyze:failures` and read `reports/failure-analysis.md` and `reports/execution-summary.json`.
2. For each failure, inspect the trace, screenshot and `api-calls.json` attachment under `test-results/`.
3. Decide root cause: product bug, test bug, locator drift, test data, or environment. Give evidence.
4. For locator drift, use the Playwright MCP server to inspect the page and propose a replacement role/label/testid locator.
5. Output a table: test, root cause, evidence, proposed fix. Do not modify files until the user approves each fix. Never weaken an assertion to make a test pass.
