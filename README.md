# Oystara MCP Server

A [Model Context Protocol](https://modelcontextprotocol.io) server for [Oystara](https://oystara.com).
Ask your AI assistant about partners, conversions and commissions across Rewardful, Tapfiliate, Tolt and FirstPromoter.

All tools are **read-only**.

## Connect

Remote (OAuth 2.1 + PKCE, Streamable HTTP): `https://mcp.oystara.com/mcp`

```json
{ "mcpServers": { "oystara": { "url": "https://mcp.oystara.com/mcp" } } }
```

API key (headless): send `Authorization: Bearer oys_...`.

Local stdio:

```json
{
  "mcpServers": {
    "oystara": {
      "command": "npx",
      "args": ["-y", "@oystara/mcp-server"],
      "env": { "OYSTARA_API_KEY": "oys_xxxxxxxx_xxxxxxxx" }
    }
  }
}
```

## Tools

| Tool | Description |
|------|-------------|
| `oystara_auth_status` | Auth status |
| `oystara_get_organization` | Signed-in user + org (OAuth only) |
| `oystara_list_connections` | Connected affiliate platforms |
| `oystara_list_partners` / `oystara_get_partner` | Partners |
| `oystara_list_conversions` / `oystara_get_conversion` | Conversions |
| `oystara_list_commissions` / `oystara_get_commission` | Commissions |
| `oystara_list_webhook_endpoints` | Outbound webhook endpoints |

### Auth modes map to different backend surfaces

| Credential | Backend | Behavior |
|---|---|---|
| `oys_` API key | `/v1/*` + `X-Connection-Id` | `connection_id` required, filters + cursor pagination, get-by-id |
| OAuth (Supabase JWT) | `/admin/*` | Most recent items across all connections (max 50), no filters, no get-by-id |

## How OAuth works

The MCP server is only an OAuth **resource server**. It serves
`/.well-known/oauth-protected-resource` pointing at your Supabase project's
authorization server, verifies the JWT (JWKS, `aud=authenticated`) and forwards it to the Oystara API,
which already verifies Supabase JWTs on `/admin/*`.

## Config

See `.env.example`. `AUTH_ISSUER` = `https://<project-ref>.supabase.co/auth/v1`.

## Develop

```bash
npm install
npm run typecheck && npm test
npm run dev:http   # http://localhost:3100/mcp
npx @modelcontextprotocol/inspector node dist/index.js
```

Deploy: `docker compose up -d --build` (see `sh/deploy.sh`), behind HTTPS at `mcp.oystara.com`.
