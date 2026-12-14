import { test as base, expect } from '@playwright/test';
import { ApiClient } from '../src/api/apiClient';
import { PostsClient } from '../src/api/clients/postsClient';
import { getConfig, type AppConfig } from '../src/core/config';
import { createLogger, type Logger } from '../src/core/logger/logger';
import { secrets } from '../src/core/security/secrets';
import { TodoPage } from '../src/pages/todoPage';
import { TestDataFactory } from '../src/test-data/factory';

interface TestFixtures {
  logger: Logger;
  apiClient: ApiClient;
  postsClient: PostsClient;
  todoPage: TodoPage;
  testData: TestDataFactory;
}

interface WorkerFixtures {
  appConfig: AppConfig;
}

export const test = base.extend<TestFixtures, WorkerFixtures>({
  appConfig: [
    async ({}, use) => {
      await use(getConfig());
    },
    { scope: 'worker' },
  ],

  logger: async ({ appConfig }, use, testInfo) => {
    const logger = createLogger(testInfo.title, appConfig.logLevel);
    logger.info(`start [${testInfo.project.name}] env=${appConfig.env}`);
    await use(logger);
    logger.info(`end status=${testInfo.status ?? 'unknown'}`);
  },

  apiClient: async ({ playwright, appConfig, logger }, use, testInfo) => {
    const token = await secrets.get('API_TOKEN');
    const context = await playwright.request.newContext({
      baseURL: appConfig.apiBaseUrl,
      extraHTTPHeaders: token ? { Authorization: `Bearer ${token}` } : {},
    });
    const client = new ApiClient(context, { readOnly: appConfig.readOnly, logger });
    await use(client);
    if (client.getCalls().length > 0) {
      await testInfo.attach('api-calls.json', {
        body: JSON.stringify(client.getCalls(), null, 2),
        contentType: 'application/json',
      });
    }
    await context.dispose();
  },

  postsClient: async ({ apiClient }, use) => {
    await use(new PostsClient(apiClient));
  },

  todoPage: async ({ page }, use) => {
    await use(new TodoPage(page));
  },

  testData: async ({}, use) => {
    await use(new TestDataFactory());
  },
});

export { expect };
