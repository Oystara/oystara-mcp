import { describe, it, expect, vi, afterEach } from 'vitest';
import { OystaraApiClient } from '../src/client/oystaraApiClient.js';

const key = { userId: 'k', accessToken: 'oys_abcd_secretsecretsecret', expiresAt: Date.now() + 1e6, authType: 'api_key' as const };
const oauth = { userId: 'u', accessToken: 'jwt', expiresAt: Date.now() + 1e6, authType: 'oauth' as const };

afterEach(() => vi.restoreAllMocks());

function mockFetch(body: unknown) {
  return vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify(body), { status: 200 }));
}

describe('OystaraApiClient routing', () => {
  it('API key uses /v1 with X-Connection-Id', async () => {
    const f = mockFetch({ data: [], has_more: false });
    await new OystaraApiClient(key).listPartners({ connection_id: 'c1', limit: 5 });
    const [url, init] = f.mock.calls[0] as [string, RequestInit];
    expect(url).toContain('/v1/partners?limit=5');
    expect((init.headers as Record<string, string>)['X-Connection-Id']).toBe('c1');
  });

  it('API key without connection_id is rejected', async () => {
    await expect(new OystaraApiClient(key).listPartners({})).rejects.toThrow(/connection_id/);
  });

  it('OAuth uses /admin recent feed, capped at 50', async () => {
    const f = mockFetch({ data: [{ id: 'ptr_1' }], connections_count: 1, failed_count: 0 });
    const page = await new OystaraApiClient(oauth).listPartners({ limit: 100 });
    expect((f.mock.calls[0] as [string])[0]).toContain('/admin/partners?limit=50');
    expect(page.data).toHaveLength(1);
  });

  it('OAuth cannot fetch by id', async () => {
    await expect(new OystaraApiClient(oauth).getPartner('c1', 'ptr_1')).rejects.toThrow(/API-key/);
  });
});
