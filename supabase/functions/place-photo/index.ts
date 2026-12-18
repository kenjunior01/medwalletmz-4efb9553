import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { isAdminOrInternal } from '../_shared/requestAuth.ts';

// Proxy for a Google Places photo, used only by the administrator catalogue tools.
// Query: ?name=<photoResourceName>&max=<px>
const GATEWAY = Deno.env.get('MAPS_GATEWAY_URL') ?? '';
const PHOTO_NAME = /^places\/[A-Za-z0-9_-]{1,256}\/photos\/[A-Za-z0-9_-]{1,512}$/;
const PHOTO_HOSTS = ['.googleusercontent.com', '.googleapis.com'];

const text = (message: string, status: number) => new Response(message, { status, headers: corsHeaders });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    // Photo lookups are billed, so they are reserved for administrators and server tasks.
    if (!await isAdminOrInternal(req)) return text('Acesso administrativo necessário', 403);
    const gatewayKey = Deno.env.get('AI_GATEWAY_API_KEY');
    const mapsKey = Deno.env.get('GOOGLE_MAPS_API_KEY');
    if (!GATEWAY || !gatewayKey || !mapsKey) return text('photo unavailable', 503);

    const url = new URL(req.url);
    const name = url.searchParams.get('name') ?? '';
    if (!PHOTO_NAME.test(name)) return text('invalid name', 400);
    const requested = Number(url.searchParams.get('max') ?? '600');
    if (!Number.isInteger(requested) || requested < 100 || requested > 1600) return text('invalid max', 400);

    const resp = await fetch(`${GATEWAY}/places/v1/${name}/media?maxHeightPx=${requested}&skipHttpRedirect=true`, {
      headers: { Authorization: `Bearer ${gatewayKey}`, 'X-Connection-Api-Key': mapsKey },
      signal: AbortSignal.timeout(10000),
    });
    if (!resp.ok) return text('photo unavailable', 404);
    const photoUri: unknown = (await resp.json()).photoUri;
    let target: URL;
    try { target = new URL(String(photoUri)); } catch { return text('photo unavailable', 404); }
    // Only Google's own image hosts are fetched from the server.
    if (target.protocol !== 'https:' || !PHOTO_HOSTS.some(host => target.hostname.endsWith(host))) return text('photo unavailable', 404);

    const img = await fetch(target, { signal: AbortSignal.timeout(10000) });
    if (!img.ok) return text('photo unavailable', 502);
    return new Response(await img.arrayBuffer(), {
      headers: { ...corsHeaders, 'Content-Type': img.headers.get('content-type') || 'image/jpeg', 'Cache-Control': 'private, max-age=86400' },
    });
  } catch (e) {
    console.error('place-photo error:', e instanceof Error ? e.name : 'UnknownError');
    return text('photo unavailable', 500);
  }
});
