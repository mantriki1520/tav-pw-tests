import type { Locator } from '@playwright/test';
import { createLogger } from '../logger/logger';

const log = createLogger('locator-healing');

export interface HealingEvent {
  name: string;
  usedIndex: number;
  usedLocator: string;
}

const events: HealingEvent[] = [];

/**
 * Returns the first candidate that attaches within the timeout. Candidates are ordered by
 * preference; using a fallback is recorded so the primary locator can be reviewed and fixed.
 * It never rewrites code on its own.
 */
export async function resolveWithFallback(
  name: string,
  candidates: readonly Locator[],
  timeoutMs = 2_000,
): Promise<Locator> {
  for (const [index, candidate] of candidates.entries()) {
    try {
      await candidate.first().waitFor({ state: 'attached', timeout: timeoutMs });
    } catch {
      continue;
    }
    if (index > 0) {
      const event = { name, usedIndex: index, usedLocator: candidate.toString() };
      events.push(event);
      log.warn(`Primary locator for "${name}" failed; fallback used`, event);
    }
    return candidate;
  }
  throw new Error(`None of ${candidates.length} candidate locators matched for "${name}"`);
}

export function getHealingEvents(): readonly HealingEvent[] {
  return events;
}
