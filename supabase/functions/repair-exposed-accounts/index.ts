import { createClient } from 'npm:@supabase/supabase-js@2';
import { currentUser, isInternalRequest } from '../_shared/requestAuth.ts';
import { compromisedAccounts, compromisedAccountIds, createDiscardedPassword } from '../_shared/compromisedAccountPolicy.ts';

const repairKey = 'exposed_seed_password_rotated_at';
const recoveryUrl = 'https://medwalletmz.online/auth/change-password?recovery=1';

Deno.serve(async (req) => {
  const reply = (data: unknown, status = 200) => Response.json(data, { status });
  if (req.method !== 'POST') return reply({ error: 'Method not allowed' }, 405);
  if (!isInternalRequest(req)) {
    const identity = await currentUser(req);
    if (!identity) return reply({ error: 'Forbidden' }, 403);
    const { data: roles, error: roleError } = await identity.client.from('user_roles')
      .select('role').eq('user_id', identity.user.id).eq('role', 'admin');
    const { data: profile, error: profileError } = await identity.client.from('profiles')
      .select('is_active').eq('user_id', identity.user.id).maybeSingle();
    if (roleError || profileError || !roles?.length || profile?.is_active === false) {
      return reply({ error: 'Forbidden' }, 403);
    }
  }
  const body = await req.json().catch(() => null);
  if (body?.confirm !== 'invalidate-six-exposed-passwords') return reply({ error: 'Confirmation required' }, 400);
  const url = Deno.env.get('SUPABASE_URL');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
  if (!url || !serviceKey || !anonKey) return reply({ error: 'Service unavailable' }, 503);
  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const recovery = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const results = [];
  for (const email of compromisedAccounts) {
    const { data, error: lookupError } = await admin.auth.admin.getUserById(compromisedAccountIds[email]);
    const user = data.user;
    if (lookupError || !user || user.email !== email) {
      results.push({ email, status: 'lookup_failed', providerStatus: lookupError?.status, providerCode: lookupError?.code });
      continue;
    }
    if (user.app_metadata[repairKey]) { results.push({ email, status: 'already_rotated' }); continue; }
    // GoTrue's administrative password update revokes all refresh sessions.
    // Never return, log or persist the replacement password outside Auth.
    const { error } = await admin.auth.admin.updateUserById(user.id, {
      password: createDiscardedPassword(),
      app_metadata: { ...user.app_metadata, [repairKey]: new Date().toISOString() },
    });
    if (error) { results.push({ email, status: 'rotation_failed' }); continue; }
    const { error: recoveryError } = await recovery.auth.resetPasswordForEmail(email, { redirectTo: recoveryUrl });
    results.push({ email, status: 'rotated', recovery: recoveryError ? 'request_manually' : 'email_requested' });
  }
  return reply({ results });
});