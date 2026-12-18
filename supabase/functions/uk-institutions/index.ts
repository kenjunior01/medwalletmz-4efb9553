import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { currentUser } from '../_shared/requestAuth.ts';
import { z } from 'npm:zod@3';
import { isUkPlace, providerMessage, searchBody, signDetailToken, verifyDetailToken } from './policy.ts';

const institutionRequest = z.discriminatedUnion('action', [
  z.object({ action: z.literal('search'),
    locality: z.string().trim().min(2).max(100).regex(/^[\p{L}\p{N}\s.,'’()-]+$/u),
    category: z.enum(['hospital', 'clinic', 'pharmacy', 'laboratory', 'veterinary']),
    pageToken: z.string().min(1).max(4096).optional(),
  }).strict(),
  z.object({ action: z.literal('details'), placeId: z.string().regex(/^[A-Za-z0-9_-]{1,256}$/),
    detailToken: z.string().regex(/^\d{10}\.[A-Za-z0-9_-]{43}$/) }).strict(),
]);

const GATEWAY = 'https://connector-gateway.lovable.dev/google_maps';
const SEARCH_MASK = 'places.id,places.displayName,places.formattedAddress,places.addressComponents,places.googleMapsUri,places.businessStatus,places.attributions,nextPageToken';
const DETAIL_MASK = 'id,displayName,formattedAddress,addressComponents,internationalPhoneNumber,nationalPhoneNumber,websiteUri,googleMapsUri,businessStatus,regularOpeningHours,currentOpeningHours,rating,userRatingCount,reviews,attributions,accessibilityOptions';
const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
});

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
  const requestId = crypto.randomUUID();
  try {
    const identity = await currentUser(req);
    if (!identity) return json({ error: 'Sign in to search UK institutions.', requestId }, 401);
    let body;
    try { body = await req.json(); } catch { return json({ error: 'Invalid request body.', requestId }, 400); }
    const parsed = institutionRequest.safeParse(body);
    if (!parsed.success) return json({ error: 'Check the locality and institution category.', requestId }, 400);
    const key = Deno.env.get('LOVABLE_API_KEY');
    const mapsKey = Deno.env.get('GOOGLE_MAPS_API_KEY');
    if (!key || !mapsKey) return json({ error: 'Google Maps connection requires configuration.', requestId }, 503);
    const input = parsed.data;
    const signingKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!signingKey) return json({ error: 'Institution details require configuration.', requestId }, 503);
    // Details are fetched only for a place this user received from a United Kingdom search.
    if (input.action === 'details' && !await verifyDetailToken(signingKey, identity.user.id, input.placeId, input.detailToken)) {
      return json({ error: 'Search for the institution again to open its details.', requestId }, 403);
    }
    const search = input.action === 'search';
    const response = await fetch(search ? `${GATEWAY}/places/v1/places:searchText` : `${GATEWAY}/places/v1/places/${input.placeId}`, {
      method: search ? 'POST' : 'GET',
      headers: { Authorization: `Bearer ${key}`, 'X-Connection-Api-Key': mapsKey,
        'Content-Type': 'application/json', 'X-Goog-FieldMask': search ? SEARCH_MASK : DETAIL_MASK },
      ...(search ? { body: JSON.stringify(searchBody(input)) } : {}),
      signal: AbortSignal.timeout(12000),
    });
    if (!response.ok) {
      const details = await response.text();
      console.error(JSON.stringify({ requestId, provider: 'Google Maps', status: response.status, details }));
      return json({ error: providerMessage(response.status, details), status: response.status, details, requestId }, response.status);
    }
    const data = await response.json();
    if (search) {
      // Google content stays in this response, never in the permanent platform catalogue.
      const places = await Promise.all((data.places ?? []).filter(isUkPlace).map(async (place: { id: string }) => ({
        ...place, detailToken: await signDetailToken(signingKey, identity.user.id, place.id) })));
      return json({ places, nextPageToken: data.nextPageToken ?? null,
        fetchedAt: new Date().toISOString(), source: 'Google Maps', coverage: 'Search results are not a complete national register.', requestId });
    }
    if (!isUkPlace(data)) return json({ error: 'This institution is outside the United Kingdom.', requestId }, 404);
    return json({ place: data, fetchedAt: new Date().toISOString(), source: 'Google Maps', requestId });
  } catch (error) {
    console.error(JSON.stringify({ requestId, error: error instanceof Error ? error.name : 'UnknownError' }));
    return json({ error: 'The institution service is temporarily unavailable. Please try again.', requestId }, 503);
  }
});
