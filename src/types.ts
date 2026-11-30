export interface AuthContext {
  /** Supabase user id (JWT) or an opaque `key:<hash>` id for API keys */
  userId: string;
  /** Bearer credential forwarded to the Oystara API. Never log or return this. */
  accessToken: string;
  /** Epoch ms when the credential expires (API keys: far future) */
  expiresAt: number;
  authType: 'oauth' | 'api_key';
  /** OAuth client that obtained the token (if present in the JWT) */
  clientId?: string;
}

export class OystaraApiException extends Error {
  constructor(
    public status: number,
    message: string,
    public detail?: any
  ) {
    super(message);
    this.name = 'OystaraApiException';
  }
}

export interface Page<T> {
  data: T[];
  has_more: boolean;
  next_cursor?: string;
}

export interface Connection {
  id: string;
  provider: string;
  name: string;
  program_id?: string | null;
  [key: string]: unknown;
}

export interface Partner {
  id: string;
  provider: string;
  remote_id: string;
  email?: string;
  name?: string;
  status: 'active' | 'pending' | 'suspended' | 'rejected';
  program_id?: string;
  created_at: string;
  remote_data?: unknown;
}

export interface Conversion {
  id: string;
  provider: string;
  remote_id: string;
  partner_id?: string;
  /** Integer minor units */
  amount: number;
  currency: string;
  status: string;
  customer_email?: string;
  occurred_at: string;
  remote_data?: unknown;
}

export interface Commission {
  id: string;
  provider: string;
  remote_id: string;
  partner_id?: string;
  conversion_id?: string;
  /** Integer minor units */
  amount: number;
  currency: string;
  status: 'pending' | 'approved' | 'paid' | 'denied';
  created_at: string;
  remote_data?: unknown;
}

export interface WebhookEndpoint {
  id: string;
  url: string;
  created_at: string;
}
