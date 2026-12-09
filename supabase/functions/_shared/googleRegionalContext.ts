import { parseRegionalSource, regionalStatus, type RegionalContext, type RegionalLocation } from './regionalContextPolicy.ts';

const BASE = 'https://connector-gateway.lovable.dev/google_maps';
// Deduplicate concurrent requests only; do not persist Google data or personal location.
const pending = new Map<string, Promise<RegionalContext>>();

export function googleRegionalContext(location: RegionalLocation, english: boolean): Promise<RegionalContext> {
  const key = `${location.latitude},${location.longitude},${english}`;
  const existing = pending.get(key);
  if (existing) return existing.then(context => ({ ...context, city: location.city }));
  const promise = load(location, english).finally(() => pending.delete(key));
  if (pending.size < 100) pending.set(key, promise);
  return promise;
}

async function load(location: RegionalLocation, english: boolean): Promise<RegionalContext> {
  const checked_at = new Date().toISOString();
  const context: RegionalContext = { status: 'unavailable', city: location.city, approximate: true, checked_at, sources: [] };
  const token = Deno.env.get('LOVABLE_API_KEY');
  const key = Deno.env.get('GOOGLE_MAPS_API_KEY');
  if (!token || !key) return { ...context, sources: ['weather', 'air', 'pollen'].map(kind => ({ kind: kind as 'weather' | 'air' | 'pollen', status: 'unavailable', reason: 'not_configured' })) };
  const headers = { Authorization: `Bearer ${token}`, 'X-Connection-Api-Key': key, 'Content-Type': 'application/json' };
  const params = new URLSearchParams({ 'location.latitude': String(location.latitude), 'location.longitude': String(location.longitude), languageCode: english ? 'en' : 'pt' });
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 4_000);
  const requests = [
    { kind: 'weather' as const, path: `weather/v1/currentConditions:lookup?${params}&unitsSystem=METRIC`, init: { method: 'GET' } },
    { kind: 'air' as const, path: 'airquality/v1/currentConditions:lookup', init: { method: 'POST', body: JSON.stringify({ location: { latitude: location.latitude, longitude: location.longitude }, languageCode: english ? 'en' : 'pt', universalAqi: true }) } },
    { kind: 'pollen' as const, path: `pollen/v1/forecast:lookup?${params}&days=1&plantsDescription=false`, init: { method: 'GET' } },
  ];
  try {
    const results = await Promise.all(requests.map(async ({ kind, path, init }): Promise<Partial<RegionalContext>> => {
      try {
        const response = await fetch(`${BASE}/${path}`, { ...init, headers, signal: controller.signal });
        if (!response.ok) {
          let reason = `http_${response.status}`;
          if (response.status === 403) {
            const data = await response.json().catch(() => ({}));
            const blocked = data?.error?.details?.find((v: any) => typeof v?.reason === 'string')?.reason;
            reason = blocked === 'API_KEY_HTTP_REFERRER_BLOCKED' ? 'server_key_referrer_restricted'
              : blocked === 'API_KEY_SERVICE_BLOCKED' ? 'service_not_enabled' : 'permission_denied';
          }
          // Never substitute fictional weather, safe air or low pollen on failure.
          return { sources: [{ kind, status: 'unavailable', reason }] };
        }
        return parseRegionalSource(kind, await response.json(), Date.now());
      } catch {
        return { sources: [{ kind, status: 'unavailable', reason: 'timeout_or_network' }] };
      }
    }));
    for (const result of results) {
      context.sources.push(...(result.sources ?? []));
      if (result.weather) context.weather = result.weather;
      if (result.air) context.air = result.air;
      if (result.pollen) context.pollen = result.pollen;
    }
    context.status = regionalStatus(context.sources);
    return context;
  } finally {
    clearTimeout(timeout);
  }
}