import { describe, it, expect, afterEach } from 'vitest';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { createMcpServer } from '../src/tools/registry.js';

describe('Unauthenticated MCP discovery', () => {
  const clients: Client[] = [];

  afterEach(async () => {
    for (const client of clients) {
      await client.close();
    }
    clients.length = 0;
  });

  async function connectGuest() {
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    const server = createMcpServer(null, 'test');
    const client = new Client({ name: 'test-client', version: '0.0.0' });
    clients.push(client);
    await server.connect(serverTransport);
    await client.connect(clientTransport);
    return client;
  }

  it('lists tools without authentication', async () => {
    const client = await connectGuest();
    const { tools } = await client.listTools();
    expect(tools.length).toBeGreaterThan(0);
    expect(tools.some((t) => t.name === 'oystara_list_partners')).toBe(true);
  });

  it('rejects tool calls without authentication', async () => {
    const client = await connectGuest();
    const result = await client.callTool({ name: 'oystara_auth_status', arguments: {} });
    expect(result.isError).toBe(true);
    const text = result.content?.find((c) => c.type === 'text');
    expect(text && 'text' in text ? text.text : '').toMatch(/Authentication required/i);
  });
});
