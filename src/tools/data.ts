import { z } from 'zod';
import { OystaraApiClient } from '../client/oystaraApiClient.js';
import { AuthContext } from '../types.js';

const json = (data: unknown) => ({
  content: [{ type: 'text', text: JSON.stringify(data, null, 2) }],
});

const connectionId = z
  .string()
  .uuid()
  .optional()
  .describe('Connection to query (from oystara_list_connections). Required with API-key auth; ignored with OAuth, which spans all connections.');

const listShape = {
  connection_id: connectionId,
  limit: z.number().int().min(1).max(100).optional().describe('Page size (default 25; OAuth feed is capped at 50, default 10)'),
  starting_after: z.string().max(512).optional().describe('Pagination cursor: next_cursor from the previous page (API-key auth only)'),
  partner_id: z.string().max(256).optional().describe('Only items for this partner (API-key auth only)'),
  program_id: z.string().max(256).optional().describe('Only items for this program/campaign (API-key auth only)'),
  created_after: z.string().datetime().optional().describe('RFC 3339 timestamp (API-key auth only)'),
  created_before: z.string().datetime().optional().describe('RFC 3339 timestamp (API-key auth only)'),
  include_remote_data: z.boolean().optional().describe('Include the raw provider payload (large; default false)'),
};

const getShape = {
  connection_id: z.string().uuid().describe('Connection id (from oystara_list_connections)'),
  id: z.string().min(1).max(256).describe('Oystara object id (ptr_/cnv_/com_...)'),
};

export const oystaraListConnectionsTool = {
  name: 'oystara_list_connections',
  description:
    'List connected affiliate platforms (Rewardful, Tapfiliate, Tolt, FirstPromoter) for the organization. Use the returned ids as connection_id.',
  inputSchema: z.object({}).strict(),
  handler: async (_a: {}, auth: AuthContext) => json({ data: await new OystaraApiClient(auth).listConnections() }),
};

export const oystaraGetOrganizationTool = {
  name: 'oystara_get_organization',
  description: 'Get the signed-in user and their organization (OAuth sign-in only).',
  inputSchema: z.object({}).strict(),
  handler: async (_a: {}, auth: AuthContext) => json(await new OystaraApiClient(auth).getOrganization()),
};

export const oystaraListPartnersTool = {
  name: 'oystara_list_partners',
  description:
    'List partners (affiliates) in a connected program, normalized across providers. With OAuth returns the most recent partners across all connections.',
  inputSchema: z.object(listShape).strict(),
  handler: async (a: z.infer<z.ZodObject<typeof listShape>>, auth: AuthContext) =>
    json(await new OystaraApiClient(auth).listPartners(a)),
};

export const oystaraGetPartnerTool = {
  name: 'oystara_get_partner',
  description: 'Get one partner by Oystara id (API-key auth only).',
  inputSchema: z.object(getShape).strict(),
  handler: async (a: { connection_id: string; id: string }, auth: AuthContext) =>
    json(await new OystaraApiClient(auth).getPartner(a.connection_id, a.id)),
};

export const oystaraListConversionsTool = {
  name: 'oystara_list_conversions',
  description:
    'List conversions (sales/referrals). Amounts are integer minor units (cents) plus ISO currency. With OAuth returns the most recent across all connections.',
  inputSchema: z.object(listShape).strict(),
  handler: async (a: z.infer<z.ZodObject<typeof listShape>>, auth: AuthContext) =>
    json(await new OystaraApiClient(auth).listConversions(a)),
};

export const oystaraGetConversionTool = {
  name: 'oystara_get_conversion',
  description: 'Get one conversion by Oystara id (API-key auth only).',
  inputSchema: z.object(getShape).strict(),
  handler: async (a: { connection_id: string; id: string }, auth: AuthContext) =>
    json(await new OystaraApiClient(auth).getConversion(a.connection_id, a.id)),
};

export const oystaraListCommissionsTool = {
  name: 'oystara_list_commissions',
  description:
    'List commissions (pending/approved/paid/denied). Amounts are integer minor units plus ISO currency. With OAuth returns the most recent across all connections.',
  inputSchema: z.object(listShape).strict(),
  handler: async (a: z.infer<z.ZodObject<typeof listShape>>, auth: AuthContext) =>
    json(await new OystaraApiClient(auth).listCommissions(a)),
};

export const oystaraGetCommissionTool = {
  name: 'oystara_get_commission',
  description: 'Get one commission by Oystara id (API-key auth only).',
  inputSchema: z.object(getShape).strict(),
  handler: async (a: { connection_id: string; id: string }, auth: AuthContext) =>
    json(await new OystaraApiClient(auth).getCommission(a.connection_id, a.id)),
};

export const oystaraListWebhookEndpointsTool = {
  name: 'oystara_list_webhook_endpoints',
  description: 'List outbound webhook endpoints that receive partner/conversion/commission events.',
  inputSchema: z.object({}).strict(),
  handler: async (_a: {}, auth: AuthContext) => json({ data: await new OystaraApiClient(auth).listWebhookEndpoints() }),
};
