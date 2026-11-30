#!/usr/bin/env node
/**
 * stdio entrypoint for local clients (`npx @oystara/mcp-server`).
 * Authenticates with a Oystara API key from OYSTARA_API_KEY.
 */
process.env.MCP_TRANSPORT = 'stdio';
process.env.OYSTARA_API_URL ||= 'https://api.oystara.com';

const { StdioServerTransport } = await import('@modelcontextprotocol/sdk/server/stdio.js');
const { createMcpServer } = await import('./tools/registry.js');
const { logger } = await import('./utils/logger.js');
const { fingerprint } = await import('./auth/verify.js');

const apiKey = process.env.OYSTARA_API_KEY;
if (!apiKey || !apiKey.startsWith('oys_')) {
  // stdout is the protocol channel; report on stderr.
  console.error('OYSTARA_API_KEY is required (create one at https://oystara.com -> Settings -> API keys).');
  process.exit(1);
}

const server = createMcpServer(
  {
    userId: `key:${fingerprint(apiKey)}`,
    accessToken: apiKey,
    expiresAt: 8640000000000000,
    authType: 'api_key',
  },
  'stdio'
);

await server.connect(new StdioServerTransport());
logger.info('Oystara MCP server running on stdio');

process.on('SIGINT', async () => {
  await server.close();
  process.exit(0);
});
