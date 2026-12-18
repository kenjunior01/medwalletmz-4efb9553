export const UK_QUERIES = {
  hospital: 'hospitals', clinic: 'GP surgeries and medical clinics', pharmacy: 'pharmacies',
  laboratory: 'medical diagnostic laboratories', veterinary: 'veterinary clinics',
};

export function searchBody(input: { locality: string; category: keyof typeof UK_QUERIES; pageToken?: string }) {
  return {
    textQuery: `${UK_QUERIES[input.category]} in ${input.locality}, United Kingdom`,
    languageCode: 'en', regionCode: 'GB', pageSize: 20,
    locationRestriction: { rectangle: { low: { latitude: 49.8, longitude: -8.3 }, high: { latitude: 60.9, longitude: 1.8 } } },
    ...(input.pageToken ? { pageToken: input.pageToken } : {}),
  };
}

export function isUkPlace(place: { addressComponents?: Array<{ types?: string[]; shortText?: string }> }) {
  return place.addressComponents?.some(part => part.types?.includes('country') && part.shortText === 'GB') === true;
}

export function providerMessage(status: number, body: string): string {
  let reason: string | undefined;
  try { reason = JSON.parse(body)?.error?.details?.find((d: { reason?: string }) => d.reason)?.reason; } catch { /* Non-JSON errors retain status below. */ }
  if (status === 403 && reason === 'API_KEY_HTTP_REFERRER_BLOCKED') return 'Google Maps server key is website-restricted. Set the server key application restrictions to None or IP addresses in Google Cloud Console.';
  if (status === 403 && reason === 'API_KEY_SERVICE_BLOCKED') return 'Enable Places API (New) and allow it in the Google Maps server key API restrictions in Google Cloud Console.';
  if (status === 403) return 'Google Maps access was denied. Check the server key restrictions in Google Cloud Console.';
  if (status === 429) return 'Google Maps usage limit reached. Please try again later.';
  return 'Google Maps could not complete this request. Please try again later.';
}

const DETAIL_TTL_SECONDS = 30 * 60;

async function detailSignature(secret: string, userId: string, placeId: string, expires: number): Promise<string> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', encoder.encode(`uk-institution-details:${secret}`),
    { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const bytes = new Uint8Array(await crypto.subtle.sign('HMAC', key, encoder.encode(`${userId}\n${placeId}\n${expires}`)));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** Issues a short-lived pass tying one search result to the user who received it. */
export async function signDetailToken(secret: string, userId: string, placeId: string, now = Date.now()): Promise<string> {
  const expires = Math.floor(now / 1000) + DETAIL_TTL_SECONDS;
  return `${expires}.${await detailSignature(secret, userId, placeId, expires)}`;
}

/** Details are only fetched for a place this user was shown in a United Kingdom search. */
export async function verifyDetailToken(secret: string, userId: string, placeId: string, token: string, now = Date.now()): Promise<boolean> {
  const [rawExpires, signature, ...rest] = token.split('.');
  const expires = Number(rawExpires);
  if (rest.length || !signature || !Number.isInteger(expires) || expires < Math.floor(now / 1000)) return false;
  return signature === await detailSignature(secret, userId, placeId, expires);
}
