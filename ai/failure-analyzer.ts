import fs from 'node:fs';
import path from 'node:path';
import type { ExecutionSummary, FailureCategory } from '../src/core/reporting/summaryReporter';

const ADVICE: Record<FailureCategory, string> = {
  network:
    'Environment or connectivity issue. Check target availability and retry before touching code.',
  api: 'Contract or backend issue. Compare the attached api-calls.json with the schema in src/api/schemas.',
  locator:
    'Likely UI change. Re-inspect the page (Playwright MCP) and propose a getByRole/getByLabel/getByTestId locator.',
  assertion:
    'Behaviour changed or test data is stale. Confirm expected behaviour with the product owner.',
  timeout:
    'Slow step or missing wait condition. Prefer a web-first assertion over a longer timeout.',
  unknown: 'Needs manual triage. Open the trace: npx playwright show-trace <trace.zip>.',
};

const summaryPath = path.resolve(process.argv[2] ?? 'reports/execution-summary.json');
if (!fs.existsSync(summaryPath)) {
  process.stderr.write(`No summary found at ${summaryPath}. Run the tests first.\n`);
  process.exit(1);
}

const summary = JSON.parse(fs.readFileSync(summaryPath, 'utf8')) as ExecutionSummary;
const byCategory = new Map<FailureCategory, ExecutionSummary['failures']>();
for (const failure of summary.failures) {
  byCategory.set(failure.category, [...(byCategory.get(failure.category) ?? []), failure]);
}

const lines = [
  '# Failure analysis',
  '',
  `Env: ${summary.env} | Status: ${summary.status} | Passed: ${summary.totals.passed} | Failed: ${summary.totals.failed} | Flaky: ${summary.totals.flaky}`,
  '',
];
for (const [category, failures] of byCategory) {
  lines.push(
    `## ${category} (${failures.length})`,
    '',
    `Suggested action: ${ADVICE[category]}`,
    '',
  );
  for (const f of failures) lines.push(`- [${f.project}] ${f.title} (${f.file})`);
  lines.push('');
}
if (summary.flaky.length > 0) lines.push('## Flaky', '', ...summary.flaky.map((t) => `- ${t}`), '');
if (byCategory.size === 0) lines.push('No failures.', '');
lines.push(
  '---',
  'Next step: run the `/analyze-failures` prompt in Copilot Chat with this file attached.',
  'Proposed fixes must be reviewed and approved by a human before framework code is changed.',
  '',
);

const out = path.resolve(path.dirname(summaryPath), 'failure-analysis.md');
fs.writeFileSync(out, lines.join('\n'));
process.stdout.write(`Wrote ${path.relative(process.cwd(), out)}\n`);
