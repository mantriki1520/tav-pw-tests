import { expect, test } from '@playwright/test';
import { maskDeep, maskText, registerSecret } from '../../src/core/security/masker';
import { SecretManager, type SecretProvider } from '../../src/core/security/secrets';
import { SecretError } from '../../src/core/errors';
import { categorize } from '../../src/core/reporting/summaryReporter';

test.describe('masker', () => {
  test('masks registered secret values and bearer tokens', () => {
    registerSecret('s3cr3t-value');
    expect(maskText('pw=s3cr3t-value')).toBe('pw=***');
    expect(maskText('Authorization: Bearer abc.def.ghi')).toBe('Authorization: Bearer ***');
  });

  test('masks sensitive keys recursively', () => {
    const masked = maskDeep({ user: 'bob', password: 'p', nested: [{ apiKey: 'k', ok: 1 }] });
    expect(masked).toEqual({ user: 'bob', password: '***', nested: [{ apiKey: '***', ok: 1 }] });
  });
});

test.describe('SecretManager', () => {
  const provider: SecretProvider = {
    get: (name) => Promise.resolve(name === 'PRESENT' ? 'vault-value-123' : undefined),
  };

  test('reads from the provider and registers the value for masking', async () => {
    const manager = new SecretManager(provider);
    expect(await manager.require('PRESENT')).toBe('vault-value-123');
    expect(maskText('x vault-value-123 y')).toBe('x *** y');
  });

  test('require fails without leaking values', async () => {
    const manager = new SecretManager(provider);
    await expect(manager.require('MISSING')).rejects.toThrow(SecretError);
  });
});

test.describe('failure categorisation', () => {
  test('classifies common failures', () => {
    expect(categorize('getaddrinfo ENOTFOUND host')).toBe('network');
    expect(categorize('TimeoutError: apiRequestContext.fetch: Timeout 10000ms exceeded.')).toBe(
      'network',
    );
    expect(categorize('ApiError: GET /x returned unexpected status 500')).toBe('api');
    expect(categorize('strict mode violation: locator resolved to 2 elements')).toBe('locator');
    expect(categorize('Expected: 1\nReceived: 2')).toBe('assertion');
    expect(categorize('Test timeout of 30000ms exceeded')).toBe('timeout');
    expect(categorize('boom')).toBe('unknown');
  });
});
