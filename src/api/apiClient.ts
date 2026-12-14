import type { APIRequestContext } from '@playwright/test';
import type { z } from 'zod';
import { ApiError, FrameworkError } from '../core/errors';
import type { Logger } from '../core/logger/logger';
import { maskDeep } from '../core/security/masker';

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface ApiRequestOptions<T = unknown> {
  data?: unknown;
  params?: Record<string, string | number | boolean>;
  headers?: Record<string, string>;
  /** Response body schema; validated for successful responses. */
  schema?: z.ZodType<T>;
  /** Non-2xx statuses that are expected (negative tests). */
  allowedStatus?: readonly number[];
}

export interface ApiResponse<T> {
  status: number;
  body: T;
  durationMs: number;
}

export interface ApiCallRecord {
  method: HttpMethod;
  url: string;
  status: number;
  durationMs: number;
  request?: unknown;
  response?: unknown;
}

export interface ApiClientOptions {
  readOnly: boolean;
  logger: Logger;
}

const SAFE_METHODS: readonly HttpMethod[] = ['GET'];

export class ApiClient {
  private readonly calls: ApiCallRecord[] = [];

  constructor(
    private readonly context: APIRequestContext,
    private readonly options: ApiClientOptions,
  ) {}

  get<T = unknown>(url: string, options?: ApiRequestOptions<T>): Promise<ApiResponse<T>> {
    return this.request('GET', url, options);
  }

  post<T = unknown>(url: string, options?: ApiRequestOptions<T>): Promise<ApiResponse<T>> {
    return this.request('POST', url, options);
  }

  put<T = unknown>(url: string, options?: ApiRequestOptions<T>): Promise<ApiResponse<T>> {
    return this.request('PUT', url, options);
  }

  patch<T = unknown>(url: string, options?: ApiRequestOptions<T>): Promise<ApiResponse<T>> {
    return this.request('PATCH', url, options);
  }

  delete<T = unknown>(url: string, options?: ApiRequestOptions<T>): Promise<ApiResponse<T>> {
    return this.request('DELETE', url, options);
  }

  getCalls(): readonly ApiCallRecord[] {
    return this.calls;
  }

  async request<T = unknown>(
    method: HttpMethod,
    url: string,
    options: ApiRequestOptions<T> = {},
  ): Promise<ApiResponse<T>> {
    if (this.options.readOnly && !SAFE_METHODS.includes(method)) {
      throw new FrameworkError(`${method} ${url} blocked: environment is read-only`);
    }

    const started = Date.now();
    const response = await this.context.fetch(url, {
      method,
      data: options.data,
      params: options.params,
      headers: options.headers,
    });
    const durationMs = Date.now() - started;
    const status = response.status();
    const text = await response.text();

    let body: unknown;
    if (text) {
      try {
        body = JSON.parse(text);
      } catch {
        body = text;
      }
    }

    this.calls.push({
      method,
      url,
      status,
      durationMs,
      request: maskDeep(options.data),
      response: maskDeep(body),
    });
    this.options.logger.info(`${method} ${url} -> ${status} (${durationMs}ms)`);

    const accepted = options.allowedStatus ? options.allowedStatus.includes(status) : response.ok();
    if (!accepted) {
      throw new ApiError(`${method} ${url} returned unexpected status ${status}`, {
        method,
        url,
        status,
        body: maskDeep(body),
      });
    }

    if (options.schema && response.ok()) {
      const result = options.schema.safeParse(body);
      if (!result.success) {
        throw new ApiError(
          `${method} ${url} response failed schema validation: ${result.error.issues
            .map((issue) => `${issue.path.join('.') || '(root)'}: ${issue.message}`)
            .join('; ')}`,
          { method, url, status, body: maskDeep(body) },
        );
      }
      return { status, body: result.data, durationMs };
    }

    return { status, body: body as T, durationMs };
  }
}
