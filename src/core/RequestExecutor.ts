import { RequestConfig } from './RequestBuilder';

export interface ReqflowResponse<T = unknown> {
  data: T;
  status: number;
  headers: Record<string, string>;
  fromCache: boolean;
}

const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

async function fetchWithTimeout(
  config: RequestConfig
): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = config.timeout
    ? setTimeout(() => controller.abort(), config.timeout)
    : null;

  try {
    const response = await fetch(config.url, {
      method: config.method,
      headers: config.headers,
      body: config.body ? JSON.stringify(config.body) : undefined,
      signal: controller.signal,
    });
    return response;
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
}

export async function executeRequest<T>(
  config: RequestConfig,
  cache: Map<string, { data: ReqflowResponse<T>; expiresAt: number }>
): Promise<ReqflowResponse<T>> {
  if (config.cacheKey) {
    const cached = cache.get(config.cacheKey);
    if (cached && Date.now() < cached.expiresAt) {
      return { ...cached.data, fromCache: true };
    }
  }

  const maxAttempts = (config.retries ?? 0) + 1;
  let lastError: Error | null = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const response = await fetchWithTimeout(config);
      const data: T = await response.json();
      const headers: Record<string, string> = {};
      response.headers.forEach((value, key) => { headers[key] = value; });

      const result: ReqflowResponse<T> = {
        data,
        status: response.status,
        headers,
        fromCache: false,
      };

      if (config.cacheKey && config.cacheTtl) {
        cache.set(config.cacheKey, {
          data: result,
          expiresAt: Date.now() + config.cacheTtl,
        });
      }

      return result;
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
      if (attempt < maxAttempts && config.retryDelay) {
        await sleep(config.retryDelay * attempt);
      }
    }
  }

  throw lastError ?? new Error('Request failed');
}
