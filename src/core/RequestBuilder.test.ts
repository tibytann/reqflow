import { RequestBuilder } from './RequestBuilder';
import { ReqflowClient } from './ReqflowClient';

describe('RequestBuilder', () => {
  it('creates a GET request with correct defaults', () => {
    const config = RequestBuilder.get('https://api.example.com/users').build();
    expect(config.url).toBe('https://api.example.com/users');
    expect(config.method).toBe('GET');
    expect(config.body).toBeUndefined();
  });

  it('chains builder methods correctly', () => {
    const config = RequestBuilder.post('https://api.example.com/users')
      .withHeaders({ 'Content-Type': 'application/json' })
      .withBody({ name: 'Alice' })
      .withTimeout(5000)
      .withRetry(3, 500)
      .withCache('users-list', 60000)
      .build();

    expect(config.method).toBe('POST');
    expect(config.headers).toEqual({ 'Content-Type': 'application/json' });
    expect(config.body).toEqual({ name: 'Alice' });
    expect(config.timeout).toBe(5000);
    expect(config.retries).toBe(3);
    expect(config.retryDelay).toBe(500);
    expect(config.cacheKey).toBe('users-list');
    expect(config.cacheTtl).toBe(60000);
  });

  it('merges headers when called multiple times', () => {
    const config = RequestBuilder.get('https://api.example.com')
      .withHeaders({ Authorization: 'Bearer token' })
      .withHeaders({ 'X-Custom': 'value' })
      .build();

    expect(config.headers).toEqual({
      Authorization: 'Bearer token',
      'X-Custom': 'value',
    });
  });
});

describe('ReqflowClient', () => {
  it('merges default headers with request headers', async () => {
    const client = new ReqflowClient();
    client.setDefaultHeaders({ Authorization: 'Bearer global-token' });

    const fetchMock = jest.fn().mockResolvedValue({
      json: async () => ({ id: 1 }),
      status: 200,
      headers: { forEach: jest.fn() },
    });
    global.fetch = fetchMock;

    await client.send(
      RequestBuilder.get('https://api.example.com/me').withHeaders({ 'X-Req': '1' })
    );

    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.example.com/me',
      expect.objectContaining({
        headers: { Authorization: 'Bearer global-token', 'X-Req': '1' },
      })
    );
  });

  it('clears cache by key', () => {
    const client = new ReqflowClient();
    (client as any).cache.set('my-key', { data: {}, expiresAt: Date.now() + 10000 });
    client.clearCache('my-key');
    expect((client as any).cache.has('my-key')).toBe(false);
  });
});
