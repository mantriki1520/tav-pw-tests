import { expect, test } from '@playwright/test';
import { ConfigError } from '../../src/core/errors';
import { loadConfig } from '../../src/core/config';

test.describe('loadConfig', () => {
  test('applies defaults', () => {
    const cfg = loadConfig({});
    expect(cfg.env).toBe('qa');
    expect(cfg.headless).toBe(true);
    expect(cfg.readOnly).toBe(false);
    expect(cfg.auth).toEqual({ enabled: false, loginUrl: undefined, roles: ['user'] });
  });

  test('treats empty values as unset', () => {
    expect(loadConfig({ TEST_ENV: '', WORKERS: '' }).env).toBe('qa');
  });

  test('forces prod to read-only', () => {
    expect(loadConfig({ TEST_ENV: 'prod', READ_ONLY: 'false' }).readOnly).toBe(true);
  });

  test('allows URL and role overrides', () => {
    const cfg = loadConfig({
      BASE_URL: 'https://example.test',
      AUTH_ROLES: 'user, admin',
      RETRIES: '2',
    });
    expect(cfg.baseUrl).toBe('https://example.test');
    expect(cfg.auth.roles).toEqual(['user', 'admin']);
    expect(cfg.retries).toBe(2);
  });

  test('rejects invalid values with a readable error', () => {
    expect(() => loadConfig({ TEST_ENV: 'staging' })).toThrow(ConfigError);
    expect(() => loadConfig({ BASE_URL: 'not-a-url' })).toThrow(/BASE_URL/);
  });
});
