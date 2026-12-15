/**
 * IP detection is only a user-requested suggestion. It is never applied
 * automatically and is never considered proof of residence or service region.
 *
 * Architecture:
 * - ip_detected_country   -> ephemeral suggestion, low confidence (from edge header or geojs.io)
 * - user_selected_country -> explicit preference (localStorage)
 * - service_region        -> region effectively used in services (derived from user_selected_country)
 * - legal_residency       -> separate data, provided by user when needed
 * - language              -> independent preference
 * - currency              -> independent preference/market
 */

const CACHE_KEY = 'mw_region_ip_detected';
const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // re-detect once per day
const TIMEOUT_MS = 4000;

/**
 * Returns the ISO country code from IP (e.g., 'GB') or null if failed,
 * blocked by adblocker, or timeout — never throws.
 * 
 * Priority:
 * 1. Edge/CDN header (CF-IPCountry) - most reliable, no external call
 * 2. geojs.io fallback - only if header not available
 */
export async function detectCountryByIp(): Promise<string | null> {
  // 1. Try edge/CDN header first (set by Cloudflare, Vercel, Netlify, etc.)
  // This is available via a meta tag or can be passed from server
  const edgeCountry = getEdgeCountryHeader();
  if (edgeCountry) {
    return edgeCountry;
  }

  // 2. Fallback to cached geojs.io result
  try {
    const raw = sessionStorage.getItem(CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { code?: string; ts?: number };
      if (parsed.code && parsed.ts && Date.now() - parsed.ts < CACHE_TTL_MS) {
        return parsed.code;
      }
    }
  } catch {
    // sessionStorage unavailable — continue without cache
  }

  // 3. Call geojs.io as last resort
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
    const res = await fetch('https://get.geojs.io/v1/ip/country.json', {
      signal: ctrl.signal,
      headers: { Accept: 'application/json' },
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    const data = await res.json();
    const code = typeof data?.country === 'string' ? data.country.toUpperCase() : null;
    if (code && /^[A-Z]{2}$/.test(code)) {
      try {
        sessionStorage.setItem(CACHE_KEY, JSON.stringify({ code, ts: Date.now() }));
      } catch {
        // no storage — result valid only for this call
      }
      return code;
    }
  } catch {
    // offline / timeout / adblocker — silent fallback
  }
  return null;
}

/**
 * Reads the edge/CDN country header from a meta tag injected by the server.
 * The server (or edge function) should inject: <meta name="cf-ipcountry" content="GB">
 */
function getEdgeCountryHeader(): string | null {
  if (typeof document === 'undefined') return null;
  const meta = document.querySelector('meta[name="cf-ipcountry"]');
  if (meta) {
    const code = meta.getAttribute('content')?.toUpperCase();
    if (code && /^[A-Z]{2}$/.test(code)) return code;
  }
  return null;
}

/**
 * Clear the IP detection cache (e.g., when network changes)
 */
export function clearIpDetectionCache(): void {
  try {
    sessionStorage.removeItem(CACHE_KEY);
  } catch {
    // ignore
  }
}