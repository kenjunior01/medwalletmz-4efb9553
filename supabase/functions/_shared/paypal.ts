export { paypalBillingPlanMatches } from './paypalPlanPolicy.ts';

export type UkPlanSlug = 'basic' | 'family' | 'premium';

export function isUkPlanSlug(value: unknown): value is UkPlanSlug {
  return value === 'basic' || value === 'family' || value === 'premium';
}

const PLAN_SECRET_NAMES: Record<UkPlanSlug, { trial: string; standard: string }> = {
  basic: {
    trial: 'PAYPAL_UK_PLAN_BASIC_TRIAL',
    standard: 'PAYPAL_UK_PLAN_BASIC_STANDARD',
  },
  family: {
    trial: 'PAYPAL_UK_PLAN_FAMILY_TRIAL',
    standard: 'PAYPAL_UK_PLAN_FAMILY_STANDARD',
  },
  premium: {
    trial: 'PAYPAL_UK_PLAN_PREMIUM_TRIAL',
    standard: 'PAYPAL_UK_PLAN_PREMIUM_STANDARD',
  },
};

export class PayPalApiError extends Error {
  constructor(readonly status: number) {
    super('PayPal API request failed');
    this.name = 'PayPalApiError';
  }
}

export function paypalBaseUrl(): string {
  const environment = Deno.env.get('PAYPAL_ENVIRONMENT') ?? 'sandbox';
  if (environment === 'live') return 'https://api-m.paypal.com';
  if (environment === 'sandbox') return 'https://api-m.sandbox.paypal.com';
  throw new Error('Invalid PayPal environment');
}

export function paypalPlanId(slug: UkPlanSlug, trial: boolean): string | null {
  const envName = PLAN_SECRET_NAMES[slug][trial ? 'trial' : 'standard'];
  return Deno.env.get(envName)?.trim() || null;
}

export function paypalIsConfigured(): boolean {
  const credentialsConfigured = Boolean(
    Deno.env.get('PAYPAL_CLIENT_ID')?.trim()
      && Deno.env.get('PAYPAL_CLIENT_SECRET')?.trim()
      && Deno.env.get('PAYPAL_WEBHOOK_ID')?.trim()
      && Deno.env.get('MEDWALLET_PUBLIC_URL')?.trim()
      && Object.values(PLAN_SECRET_NAMES).every((plan) =>
        Boolean(Deno.env.get(plan.trial)?.trim() && Deno.env.get(plan.standard)?.trim())
      ),
  );
  if (!credentialsConfigured) return false;
  try {
    paypalBaseUrl();
    publicAppUrl('/');
    return true;
  } catch {
    return false;
  }
}

export function publicAppUrl(path: string): string {
  const configured = Deno.env.get('MEDWALLET_PUBLIC_URL')?.trim();
  if (!configured) throw new Error('MedWallet public URL is not configured');
  const url = new URL(configured);
  if (url.protocol !== 'https:' && url.hostname !== 'localhost') {
    throw new Error('MedWallet public URL must use HTTPS');
  }
  return new URL(path, url).toString();
}

export async function paypalAccessToken(): Promise<string> {
  const clientId = Deno.env.get('PAYPAL_CLIENT_ID')?.trim();
  const clientSecret = Deno.env.get('PAYPAL_CLIENT_SECRET')?.trim();
  if (!clientId || !clientSecret) throw new Error('PayPal credentials are not configured');

  const response = await fetch(`${paypalBaseUrl()}/v1/oauth2/token`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${btoa(`${clientId}:${clientSecret}`)}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
  });
  if (!response.ok) throw new PayPalApiError(response.status);
  const data = await response.json();
  if (typeof data.access_token !== 'string') throw new Error('PayPal did not return an access token');
  return data.access_token;
}

export async function paypalApi<T>(
  token: string,
  path: string,
  options: { method?: string; body?: unknown; requestId?: string } = {},
): Promise<T | null> {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  };
  if (options.requestId) headers['PayPal-Request-Id'] = options.requestId;

  const response = await fetch(`${paypalBaseUrl()}${path}`, {
    method: options.method ?? 'GET',
    headers,
    ...(options.body === undefined ? {} : { body: JSON.stringify(options.body) }),
  });
  if (!response.ok) throw new PayPalApiError(response.status);
  if (response.status === 204) return null;
  return await response.json() as T;
}

export async function verifyPaypalWebhook(
  token: string,
  headers: Headers,
  event: unknown,
): Promise<boolean> {
  const webhookId = Deno.env.get('PAYPAL_WEBHOOK_ID')?.trim();
  if (!webhookId) throw new Error('PayPal webhook is not configured');

  const transmissionId = headers.get('paypal-transmission-id');
  const transmissionTime = headers.get('paypal-transmission-time');
  const transmissionSignature = headers.get('paypal-transmission-sig');
  const certUrl = headers.get('paypal-cert-url');
  const authAlgo = headers.get('paypal-auth-algo');
  if (!transmissionId || !transmissionTime || !transmissionSignature || !certUrl || !authAlgo) {
    return false;
  }

  const result = await paypalApi<{ verification_status?: string }>(
    token,
    '/v1/notifications/verify-webhook-signature',
    {
      method: 'POST',
      body: {
        auth_algo: authAlgo,
        cert_url: certUrl,
        transmission_id: transmissionId,
        transmission_sig: transmissionSignature,
        transmission_time: transmissionTime,
        webhook_id: webhookId,
        webhook_event: event,
      },
    },
  );
  return result?.verification_status === 'SUCCESS';
}
