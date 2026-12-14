import { expect, test } from '@playwright/test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { resolveWithFallback, getHealingEvents } from '../../src/core/locators/fallback';
import { LoginPage } from '../../src/pages/loginPage';

const LOGIN_URL = 'https://auth.test/login';
const LOGIN_HTML = `
  <form onsubmit="localStorage.setItem('session','abc123'); this.remove(); return false;">
    <label>Username <input name="u"></label>
    <label>Password <input name="p" type="password"></label>
    <button type="submit">Sign in</button>
  </form>`;

test.describe('LoginPage + storage state', () => {
  test('logs in through user-facing locators and persists the session', async ({ page }) => {
    await page.route(LOGIN_URL, (route) =>
      route.fulfill({ contentType: 'text/html', body: LOGIN_HTML }),
    );
    const loginPage = new LoginPage(page, LOGIN_URL);
    await loginPage.goto();
    await loginPage.login({ username: 'demo', password: 'demo-pass' });
    await expect(page.getByLabel(/password/i)).toBeHidden();

    const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'auth-')), 'state.json');
    await page.context().storageState({ path: file });
    const state = fs.readFileSync(file, 'utf8');
    expect(state).toContain('abc123');
  });
});

test.describe('resolveWithFallback', () => {
  test('returns the primary locator without recording healing', async ({ page }) => {
    await page.setContent('<button>Save</button>');
    const before = getHealingEvents().length;
    const found = await resolveWithFallback(
      'save',
      [page.getByRole('button', { name: 'Save' })],
      500,
    );
    await expect(found).toBeVisible();
    expect(getHealingEvents()).toHaveLength(before);
  });

  test('uses and records a fallback when the primary is missing', async ({ page }) => {
    await page.setContent('<button data-testid="save-btn">Persist</button>');
    const found = await resolveWithFallback(
      'save',
      [page.getByRole('button', { name: 'Save' }), page.getByTestId('save-btn')],
      300,
    );
    await expect(found).toHaveText('Persist');
    expect(getHealingEvents().at(-1)).toMatchObject({ name: 'save', usedIndex: 1 });
  });

  test('throws when nothing matches', async ({ page }) => {
    await page.setContent('<p>empty</p>');
    await expect(
      resolveWithFallback('x', [page.getByRole('button', { name: 'Nope' })], 200),
    ).rejects.toThrow(/candidate locators/);
  });
});
