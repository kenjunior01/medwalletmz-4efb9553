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

/** Details are only fetched for a place this user was shown in a search. */
export async function verifyDetailToken(secret: string, userId: string, placeId: string, token: string, now = Date.now()): Promise<boolean> {
  const [rawExpires, signature, ...rest] = token.split('.');
  const expires = Number(rawExpires);
  if (rest.length || !signature || !Number.isInteger(expires) || expires < Math.floor(now / 1000)) return false;
  return signature === await detailSignature(secret, userId, placeId, expires);
}
