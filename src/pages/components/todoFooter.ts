import type { Locator, Page } from '@playwright/test';

export class TodoFooter {
  readonly count: Locator;
  readonly clearCompleted: Locator;

  constructor(private readonly page: Page) {
    this.count = page.getByTestId('todo-count');
    this.clearCompleted = page.getByRole('button', { name: 'Clear completed' });
  }

  async filter(name: 'All' | 'Active' | 'Completed'): Promise<void> {
    await this.page.getByRole('link', { name }).click();
  }
}
