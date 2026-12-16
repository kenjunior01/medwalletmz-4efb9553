import { createClient } from 'npm:@supabase/supabase-js@2';
import { matchesInternalCredential } from './credentialChecks.ts';

export function isInternalRequest(req: Request): boolean {
  return matchesInternalCredential(req.headers.get('Authorization'), Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'))
    || matchesInternalCredential(req.headers.get('Authorization'), Deno.env.get('LOVABLE_CRON_SECRET'));
}

export async function currentUser(req: Request) {
  const url = Deno.env.get('SUPABASE_URL');
  const key = Deno.env.get('SUPABASE_ANON_KEY');
  const auth = req.headers.get('Authorization');
  if (!url || !key || !auth?.startsWith('Bearer ')) return null;
  const client = createClient(url, key, { global: { headers: { Authorization: auth } } });
  const { data, error } = await client.auth.getUser(auth.slice(7));
  return !error && data.user ? { user: data.user, client } : null;
}

export async function isAdminOrInternal(req: Request): Promise<boolean> {
  if (isInternalRequest(req)) return true;
  const identity = await currentUser(req);
  if (!identity) return false;
  const token = req.headers.get('Authorization')?.slice(7);
  if (token) {
    const { data: claimsData, error: claimsError } = await identity.client.auth.getClaims(token);
    if (claimsError || claimsData?.claims?.aal !== 'aal2') return false;
  }
  const { data, error } = await identity.client.rpc('has_role', { _user_id: identity.user.id, _role: 'admin' });
  return !error && data === true;
}