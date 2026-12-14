import type { Page } from '@playwright/test';
import { BasePage } from './basePage';
import type { Credentials } from '../core/auth/authManager';

export class LoginPage extends BasePage {
  constructor(
    page: Page,
    protected readonly path: string,
  ) {
    super(page);
  }

  async login({ username, password }: Credentials): Promise<void> {
    await this.page.getByLabel(/user(name)?|email/i).fill(username);
    await this.page.getByLabel(/password/i).fill(password);
    await this.page.getByRole('button', { name: /sign in|log in|login/i }).click();
  }
}
