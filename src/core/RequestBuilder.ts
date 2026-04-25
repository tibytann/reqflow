export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface RequestConfig {
  url: string;
  method: HttpMethod;
  headers?: Record<string, string>;
  body?: unknown;
  timeout?: number;
  retries?: number;
  retryDelay?: number;
  cacheKey?: string;
  cacheTtl?: number;
}

export class RequestBuilder {
  private config: RequestConfig;

  constructor(url: string, method: HttpMethod = 'GET') {
    this.config = { url, method };
  }

  static get(url: string): RequestBuilder {
    return new RequestBuilder(url, 'GET');
  }

  static post(url: string): RequestBuilder {
    return new RequestBuilder(url, 'POST');
  }

  static put(url: string): RequestBuilder {
    return new RequestBuilder(url, 'PUT');
  }

  static delete(url: string): RequestBuilder {
    return new RequestBuilder(url, 'DELETE');
  }

  withHeaders(headers: Record<string, string>): RequestBuilder {
    this.config.headers = { ...this.config.headers, ...headers };
    return this;
  }

  withBody(body: unknown): RequestBuilder {
    this.config.body = body;
    return this;
  }

  withTimeout(ms: number): RequestBuilder {
    this.config.timeout = ms;
    return this;
  }

  withRetry(retries: number, delayMs = 300): RequestBuilder {
    this.config.retries = retries;
    this.config.retryDelay = delayMs;
    return this;
  }

  withCache(key: string, ttlMs: number): RequestBuilder {
    this.config.cacheKey = key;
    this.config.cacheTtl = ttlMs;
    return this;
  }

  build(): RequestConfig {
    return { ...this.config };
  }
}
