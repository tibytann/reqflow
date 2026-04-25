import { RequestBuilder, RequestConfig } from './RequestBuilder';
import { executeRequest, ReqflowResponse } from './RequestExecutor';

export class ReqflowClient {
  private cache = new Map<
    string,
    { data: ReqflowResponse<unknown>; expiresAt: number }
  >();

  private defaultHeaders: Record<string, string> = {};

  setDefaultHeaders(headers: Record<string, string>): this {
    this.defaultHeaders = { ...this.defaultHeaders, ...headers };
    return this;
  }

  clearCache(key?: string): this {
    if (key) {
      this.cache.delete(key);
    } else {
      this.cache.clear();
    }
    return this;
  }

  async send<T>(builderOrConfig: RequestBuilder | RequestConfig): Promise<ReqflowResponse<T>> {
    const config =
      builderOrConfig instanceof RequestBuilder
        ? builderOrConfig.build()
        : builderOrConfig;

    const mergedConfig: RequestConfig = {
      ...config,
      headers: { ...this.defaultHeaders, ...config.headers },
    };

    return executeRequest<T>(
      mergedConfig,
      this.cache as Map<string, { data: ReqflowResponse<T>; expiresAt: number }>
    );
  }

  async chain<A, B>(
    first: RequestBuilder,
    transform: (response: ReqflowResponse<A>) => RequestBuilder
  ): Promise<ReqflowResponse<B>> {
    const firstResponse = await this.send<A>(first);
    const secondBuilder = transform(firstResponse);
    return this.send<B>(secondBuilder);
  }
}

export const reqflow = new ReqflowClient();
