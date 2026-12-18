// KLIPY proxy (GIFs/stickers/emojis) for signed-in users only.
// Usage: POST { kind: 'trending'|'search', media: 'gifs'|'stickers'|'clips'|'emojis', query?, page?, per_page? }
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3';
import { currentUser } from '../_shared/requestAuth.ts';

const GATEWAY = Deno.env.get('KLIPY_GATEWAY_URL') ?? '';

const klipyRequest = z.object({
  kind: z.enum(['trending', 'search']).default('trending'),
  media: z.enum(['gifs', 'stickers', 'clips', 'emojis']).default('gifs'),
  query: z.string().trim().max(80).nullish(),
  page: z.coerce.number().int().min(1).max(20).default(1),
  per_page: z.coerce.number().int().min(1).max(24).default(24),
});

const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
});

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    // The Klipy account is metered, so only a verified session may use it.
    const identity = await currentUser(req);
    if (!identity) return json({ error: 'sign_in_required' }, 401);

    const gatewayKey = Deno.env.get('AI_GATEWAY_API_KEY');
    const klipyKey = Deno.env.get('KLIPY_API_KEY');
    if (!GATEWAY || !gatewayKey || !klipyKey) {
      console.error('Klipy credentials are not configured');
      return json({ error: 'missing_credentials' }, 500);
    }

    const parsed = klipyRequest.safeParse(await req.json().catch(() => ({})));
    if (!parsed.success) return json({ error: 'invalid_request', fields: parsed.error.flatten().fieldErrors }, 400);
    const input = parsed.data;

    // The customer is always the verified user, never a value sent by the browser.
    const params = new URLSearchParams({
      customer_id: identity.user.id, page: String(input.page), per_page: String(input.per_page),
    });
    let path = 'trending';
    if (input.kind === 'search') {
      if (!input.query) return json({ error: 'missing_query' }, 400);
      path = 'search';
      params.set('q', input.query);
    }

    const res = await fetch(`${GATEWAY}/${input.media}/${path}?${params.toString()}`, {
      headers: { Authorization: `Bearer ${gatewayKey}`, 'X-Connection-Api-Key': klipyKey },
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) {
      console.error(`Klipy request failed with status ${res.status}`);
      return json({ error: 'klipy_failed', status: res.status }, 502);
    }
    const data = await res.json().catch(() => null);
    if (!data) return json({ error: 'klipy_failed' }, 502);
    return json(data);
  } catch (e) {
    console.error('klipy error:', e instanceof Error ? e.name : 'UnknownError');
    return json({ error: 'klipy_unavailable' }, 500);
  }
});
