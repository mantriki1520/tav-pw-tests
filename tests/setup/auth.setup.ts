import { expect, test as base } from '@playwright/test';
import fs from 'node:fs';
import { credentialsFor, storageStatePath } from '../../src/core/auth/authManager';
import { getConfig } from '../../src/core/config';
import { LoginPage } from '../../src/pages/loginPage';

const { auth } = getConfig();
const loginUrl = (() => {
  if (!auth.loginUrl) throw new Error('AUTH_LOGIN_URL must be set when AUTH_ENABLED=true');
  return auth.loginUrl;
})();

for (const role of auth.roles) {
  base(`authenticate as ${role}`, async ({ page }) => {
    const loginPage = new LoginPage(page, loginUrl);
    await loginPage.goto();
    await loginPage.login(await credentialsFor(role));
    await expect(page.getByLabel(/password/i)).toBeHidden();
    fs.mkdirSync('.auth', { recursive: true });
    await page.context().storageState({ path: storageStatePath(role) });
  });
}
