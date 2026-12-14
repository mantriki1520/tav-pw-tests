import { expect, test } from '../../fixtures';
import { step } from '../../src/core/reporting/step';

test.describe('Posts API', () => {
  test('gets a post matching the schema @smoke', async ({ postsClient }) => {
    const { status, body } = await postsClient.getPost(1);
    expect(status).toBe(200);
    expect(body.id).toBe(1);
  });

  test('lists posts filtered by user', async ({ postsClient }) => {
    const { body } = await postsClient.listPosts({ userId: 1 });
    expect(body.length).toBeGreaterThan(0);
    expect(body.every((post) => post.userId === 1)).toBe(true);
  });

  test('creates a post', async ({ postsClient, testData, appConfig }) => {
    test.skip(appConfig.readOnly, 'Writes are blocked in read-only environments');
    const payload = testData.post();
    const { status, body } = await step('create post', () => postsClient.createPost(payload));
    expect(status).toBe(201);
    expect(body).toMatchObject(payload);
  });

  test('returns 404 for a missing post', async ({ postsClient }) => {
    const { status } = await postsClient.getMissingPost(999_999);
    expect(status).toBe(404);
  });
});
