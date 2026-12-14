import { expect, test } from '@playwright/test';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { z } from 'zod';
import { ApiClient } from '../../src/api/apiClient';
import { ApiError, FrameworkError } from '../../src/core/errors';
import { createLogger } from '../../src/core/logger/logger';

let server: http.Server;
let baseURL: string;

test.beforeAll(async () => {
  server = http.createServer((req, res) => {
    res.setHeader('content-type', 'application/json');
    if (req.url === '/ok') res.end(JSON.stringify({ id: 1, token: 'should-be-masked' }));
    else if (req.url === '/bad-shape') res.end(JSON.stringify({ id: 'x' }));
    else res.writeHead(404).end('{}');
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  baseURL = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

test.afterAll(() => {
  server.close();
});

const schema = z.object({ id: z.number() });
const logger = createLogger('api-unit', 'error');

test.describe('ApiClient', () => {
  test('validates schema, records masked calls', async ({ playwright }) => {
    const context = await playwright.request.newContext({ baseURL });
    const client = new ApiClient(context, { readOnly: false, logger });
    const { body } = await client.get('/ok', { schema });
    expect(body.id).toBe(1);
    expect(client.getCalls()[0]?.response).toEqual({ id: 1, token: '***' });
    await context.dispose();
  });

  test('fails on schema mismatch', async ({ playwright }) => {
    const context = await playwright.request.newContext({ baseURL });
    const client = new ApiClient(context, { readOnly: false, logger });
    await expect(client.get('/bad-shape', { schema })).rejects.toThrow(/schema validation/);
    await context.dispose();
  });

  test('fails on unexpected status unless allowed', async ({ playwright }) => {
    const context = await playwright.request.newContext({ baseURL });
    const client = new ApiClient(context, { readOnly: false, logger });
    await expect(client.get('/missing')).rejects.toThrow(ApiError);
    expect((await client.get('/missing', { allowedStatus: [404] })).status).toBe(404);
    await context.dispose();
  });

  test('blocks writes when read-only', async ({ playwright }) => {
    const context = await playwright.request.newContext({ baseURL });
    const client = new ApiClient(context, { readOnly: true, logger });
    await expect(client.post('/ok', { data: {} })).rejects.toThrow(FrameworkError);
    expect(client.getCalls()).toHaveLength(0);
    await context.dispose();
  });
});
