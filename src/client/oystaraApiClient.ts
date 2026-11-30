import { appConfig } from '../config.js';
import { logger } from '../utils/logger.js';
import {
  OystaraApiException,
  AuthContext,
  Page,
  Connection,
  Partner,
  Conversion,
  Commission,
  WebhookEndpoint,
} from '../types.js';

export interface ListParams {
  connection_id?: string;
  limit?: number;
  starting_after?: string;
  partner_id?: string;
  program_id?: string;
  created_after?: string;
  created_before?: string;
  include_remote_data?: boolean;
}

/** Thrown for caller mistakes we can safely show to the model. */
export class OystaraToolError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'OystaraToolError';
  }
}

/**
 * Oystara exposes two surfaces:
 *  - `/v1/*`    `oys_` API key + `X-Connection-Id` (full read access, paginated)
 *  - `/admin/*` Supabase JWT (what OAuth sign-in yields): org-wide "recent" feeds
 *
 * This client picks the right surface for the credential type.
 */
export class OystaraApiClient {
  private baseUrl = appConfig.oystaraApiUrl;
  private accessToken: string;
  private authType: AuthContext['authType'];

  constructor(auth: AuthContext) {
    this.accessToken = auth.accessToken;
    this.authType = auth.authType;
  }

  private get isKey() {
    return this.authType === 'api_key';
  }

  private requireConnection(connectionId?: string): string {
    if (!connectionId) {
      throw new OystaraToolError(
        'connection_id is required when authenticating with an API key. Call oystara_list_connections first.'
      );
    }
    return connectionId;
  }

  private requireApiKey(feature: string): never {
    throw new OystaraToolError(
      `${feature} requires API-key authentication (OAuth sign-in only exposes recent activity across all connections).`
    );
  }

  private async request<T>(path: string, headers: Record<string, string> = {}): Promise<T> {
    let response: Response;
    try {
      response = await fetch(`${this.baseUrl}${path}`, {
        method: 'GET',
        headers: { Authorization: `Bearer ${this.accessToken}`, Accept: 'application/json', ...headers },
        redirect: 'error', // never follow redirects with the bearer token attached
        signal: AbortSignal.timeout(appConfig.backendSlowTimeoutMs),
      });
    } catch (error) {
      const timedOut = error instanceof Error && (error.name === 'TimeoutError' || error.name === 'AbortError');
      logger.error('Network Error', { path, timedOut });
      throw new OystaraApiException(
        timedOut ? 504 : 502,
        timedOut ? 'Oystara API timed out' : 'Network error communicating with Oystara API'
      );
    }

    if (!response.ok) {
      const text = await response.text();
      let detail: any = text;
      try {
        detail = JSON.parse(text);
      } catch {
        /* keep text */
      }
      logger.error('API Error', { status: response.status, path, detail });
      const reason =
        response.status === 401 ? 'unauthorized'
        : response.status === 404 ? 'not found'
        : response.status === 429 ? 'rate limit or plan limit reached'
        : response.status >= 500 ? 'upstream error'
        : (typeof detail?.detail === 'string' ? detail.detail : response.statusText);
      throw new OystaraApiException(response.status, `Oystara API request failed (${response.status}): ${reason}`, detail);
    }
    return (await response.json()) as T;
  }

  private query(params: Record<string, string | number | boolean | undefined>): string {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== '') q.set(k, String(v));
    const s = q.toString();
    return s ? `?${s}` : '';
  }

  private async list<T>(resource: 'partners' | 'conversions' | 'commissions', p: ListParams): Promise<Page<T>> {
    if (this.isKey) {
      const id = this.requireConnection(p.connection_id);
      return this.request<Page<T>>(
        `/v1/${resource}${this.query({
          limit: p.limit,
          starting_after: p.starting_after,
          partner_id: p.partner_id,
          program_id: p.program_id,
          created_after: p.created_after,
          created_before: p.created_before,
          include_remote_data: p.include_remote_data,
        })}`,
        { 'X-Connection-Id': id }
      );
    }
    // OAuth: org-wide recent feed (limit 1..50, no filters or cursors).
    const res = await this.request<{ data: T[]; connections_count: number; failed_count: number }>(
      `/admin/${resource}${this.query({ limit: Math.min(p.limit ?? 10, 50) })}`
    );
    return { data: res.data, has_more: false };
  }

  private async getOne<T>(resource: string, connectionId: string | undefined, id: string): Promise<T> {
    if (!this.isKey) this.requireApiKey(`Fetching a single ${resource.replace(/s$/, '')} by id`);
    const conn = this.requireConnection(connectionId);
    return this.request<T>(`/v1/${resource}/${encodeURIComponent(id)}`, { 'X-Connection-Id': conn });
  }

  async listConnections(): Promise<Connection[]> {
    const res = await this.request<{ data: Connection[] }>(this.isKey ? '/v1/connections' : '/admin/connections');
    return res.data;
  }

  async listWebhookEndpoints(): Promise<WebhookEndpoint[]> {
    const res = await this.request<{ data: WebhookEndpoint[] }>(
      this.isKey ? '/v1/webhook-endpoints' : '/admin/webhook-endpoints'
    );
    return res.data;
  }

  async getOrganization() {
    if (this.isKey) this.requireApiKey('Organization lookup');
    return this.request<{ user_id: string; organization: { id: string; name: string } | null }>(
      '/admin/organizations/me'
    );
  }

  listPartners(p: ListParams) { return this.list<Partner>('partners', p); }
  listConversions(p: ListParams) { return this.list<Conversion>('conversions', p); }
  listCommissions(p: ListParams) { return this.list<Commission>('commissions', p); }
  getPartner(connectionId: string | undefined, id: string) { return this.getOne<Partner>('partners', connectionId, id); }
  getConversion(connectionId: string | undefined, id: string) { return this.getOne<Conversion>('conversions', connectionId, id); }
  getCommission(connectionId: string | undefined, id: string) { return this.getOne<Commission>('commissions', connectionId, id); }
}
