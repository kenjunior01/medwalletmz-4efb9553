/**
 * IP detection is only a user-requested suggestion. It is never applied
 * automatically and is never considered proof of residence or service region.
 */

const CACHE_KEY = 'mw_region_ip_detected';
const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // volta a detetar 1× por dia
const TIMEOUT_MS = 4000;

/**
 * Devolve o código ISO do país pelo IP (ex.: 'GB') ou null se falhar,
 * for bloqueado por adblocker ou houver timeout — nunca lança erro.
 */
export async function detectCountryByIp(): Promise<string | null> {
  // Cache em sessionStorage: evita chamadas repetidas na mesma sessão
  try {
    const raw = sessionStorage.getItem(CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { code?: string; ts?: number };
      if (parsed.code && parsed.ts && Date.now() - parsed.ts < CACHE_TTL_MS) {
        return parsed.code;
      }
    }
  } catch {
    // sessionStorage indisponível — segue sem cache
  }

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
        // sem storage — resultado vale apenas para esta chamada
      }
      return code;
    }
  } catch {
    // offline / timeout / adblocker — fallback silencioso (GB no CountryContext)
  }
  return null;
}
