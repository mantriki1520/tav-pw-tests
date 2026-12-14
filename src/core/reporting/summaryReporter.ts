import fs from 'node:fs';
import path from 'node:path';
import { stripVTControlCharacters } from 'node:util';
import type { FullConfig, FullResult, Reporter, Suite, TestCase } from '@playwright/test/reporter';
import { maskText } from '../security/masker';

export type FailureCategory = 'network' | 'api' | 'locator' | 'assertion' | 'timeout' | 'unknown';

export interface FailureRecord {
  title: string;
  file: string;
  project: string;
  category: FailureCategory;
  error: string;
}

export interface ExecutionSummary {
  env: string;
  startedAt: string;
  durationMs: number;
  status: string;
  totals: { passed: number; failed: number; flaky: number; skipped: number };
  failures: FailureRecord[];
  flaky: string[];
  slowest: { title: string; durationMs: number }[];
}

export function categorize(message: string): FailureCategory {
  if (/net::|ECONN|ENOTFOUND|ETIMEDOUT|EAI_AGAIN|apiRequestContext\.fetch: Timeout/i.test(message))
    return 'network';
  if (/ApiError|unexpected status|schema validation/i.test(message)) return 'api';
  if (/strict mode violation|waiting for (get|locator)|resolved to 0/i.test(message))
    return 'locator';
  if (/Expected|Received|expect\(/i.test(message)) return 'assertion';
  if (/timeout/i.test(message)) return 'timeout';
  return 'unknown';
}

class SummaryReporter implements Reporter {
  private suite?: Suite;
  private startedAt = new Date();

  constructor(private readonly options: { outputFile?: string } = {}) {}

  onBegin(_config: FullConfig, suite: Suite): void {
    this.suite = suite;
    this.startedAt = new Date();
  }

  printsToStdio(): boolean {
    return false;
  }

  onEnd(result: FullResult): void {
    const tests = this.suite?.allTests() ?? [];
    const summary: ExecutionSummary = {
      env: process.env.TEST_ENV ?? 'qa',
      startedAt: this.startedAt.toISOString(),
      durationMs: result.duration,
      status: result.status,
      totals: { passed: 0, failed: 0, flaky: 0, skipped: 0 },
      failures: [],
      flaky: [],
      slowest: [],
    };

    for (const test of tests) {
      const outcome = test.outcome();
      if (outcome === 'expected') summary.totals.passed++;
      else if (outcome === 'skipped') summary.totals.skipped++;
      else if (outcome === 'flaky') {
        summary.totals.flaky++;
        summary.flaky.push(test.titlePath().slice(1).join(' > '));
      } else summary.totals.failed++;
      if (outcome === 'unexpected') summary.failures.push(this.toFailure(test));
    }

    summary.slowest = tests
      .map((test) => ({
        title: test.titlePath().slice(1).join(' > '),
        durationMs: test.results.reduce((sum, r) => sum + r.duration, 0),
      }))
      .sort((a, b) => b.durationMs - a.durationMs)
      .slice(0, 5);

    const outputFile = path.resolve(this.options.outputFile ?? 'reports/execution-summary.json');
    fs.mkdirSync(path.dirname(outputFile), { recursive: true });
    fs.writeFileSync(outputFile, JSON.stringify(summary, null, 2));
  }

  private toFailure(test: TestCase): FailureRecord {
    const last = test.results.at(-1);
    const raw = last?.errors.map((e) => e.message ?? '').join('\n') ?? '';
    const error = maskText(stripVTControlCharacters(raw)).slice(0, 2_000);
    return {
      title: test.titlePath().slice(1).join(' > '),
      file: path.relative(process.cwd(), test.location.file),
      project: test.parent.project()?.name ?? '',
      category: categorize(error),
      error,
    };
  }
}

export default SummaryReporter;
