import { expect, type Locator, type Page } from '@playwright/test';
import { BasePage } from './basePage';
import { TodoFooter } from './components/todoFooter';

export class TodoPage extends BasePage {
  protected readonly path = '/todomvc/';

  readonly newTodoInput: Locator;
  readonly items: Locator;
  readonly footer: TodoFooter;

  constructor(page: Page) {
    super(page);
    this.newTodoInput = page.getByPlaceholder('What needs to be done?');
    this.items = page.getByTestId('todo-item');
    this.footer = new TodoFooter(page);
  }

  item(title: string): Locator {
    return this.items.filter({ hasText: title });
  }

  async addTodo(title: string): Promise<void> {
    await this.newTodoInput.fill(title);
    await this.newTodoInput.press('Enter');
  }

  async toggleTodo(title: string): Promise<void> {
    await this.item(title).getByRole('checkbox', { name: 'Toggle Todo' }).check();
  }

  async deleteTodo(title: string): Promise<void> {
    const row = this.item(title);
    await row.hover();
    await row.getByRole('button', { name: 'Delete' }).click();
    expect(row).toHaveCount(0);
  }
}
