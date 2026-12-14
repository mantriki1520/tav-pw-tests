---
description: Plan a test suite for a feature before writing any code
---

Plan tests for: ${input:feature:Feature or user story}

1. Use the Playwright MCP server to explore the feature in the browser (qa environment).
2. List scenarios (happy path, negative, edge) with priority and tags (`@smoke` for critical).
3. For each scenario give: preconditions/test data, steps, expected results, and the page objects/API clients needed (existing vs new).
4. Output the plan only. Do not write or change any files. Wait for approval.
