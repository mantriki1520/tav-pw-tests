import { randomUUID } from 'node:crypto';
import type { NewPost } from '../api/schemas/post';

const unique = (): string => randomUUID().slice(0, 8);

export class TestDataFactory {
  todoTitle(prefix = 'todo'): string {
    return `${prefix}-${unique()}`;
  }

  post(overrides: Partial<NewPost> = {}): NewPost {
    return {
      userId: 1,
      title: `title-${unique()}`,
      body: `body-${unique()}`,
      ...overrides,
    };
  }
}
