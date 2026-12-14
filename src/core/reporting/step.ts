import { test } from '@playwright/test';
import { createLogger } from '../logger/logger';

const log = createLogger('step');

/** Business-level step: appears in the HTML/Allure report and in the log. */
export async function step<T>(title: string, body: () => Promise<T>): Promise<T> {
  log.info(title);
  return test.step(title, body);
}
