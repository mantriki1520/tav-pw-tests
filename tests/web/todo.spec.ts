import { expect, test } from '../../fixtures';

test.describe('Todo list', () => {
  test.beforeEach(async ({ todoPage }) => {
    await todoPage.goto();
  });

  test('adds a todo @smoke', async ({ todoPage, testData }) => {
    const title = testData.todoTitle();
    await todoPage.addTodo(title);
    await expect(todoPage.item(title)).toBeVisible();
    await expect(todoPage.footer.count).toContainText('1');
  });

  test('completes a todo', async ({ todoPage, testData }) => {
    const title = testData.todoTitle();
    await todoPage.addTodo(title);
    await todoPage.toggleTodo(title);
    await expect(todoPage.item(title)).toHaveClass(/completed/);
  });

  test('filters active todos', async ({ todoPage, testData }) => {
    const done = testData.todoTitle('done');
    const open = testData.todoTitle('open');
    await todoPage.addTodo(done);
    await todoPage.addTodo(open);
    await todoPage.toggleTodo(done);
    await todoPage.footer.filter('Active');
    await expect(todoPage.items).toHaveCount(1);
    await expect(todoPage.item(open)).toBeVisible();
  });

  test('deletes a todo', async ({ todoPage, testData }) => {
    const title = testData.todoTitle();
    await todoPage.addTodo(title);
    await todoPage.deleteTodo(title);
    await expect(todoPage.items).toHaveCount(0);
  });
});
