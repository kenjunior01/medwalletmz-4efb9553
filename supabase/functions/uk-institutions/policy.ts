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

export { signDetailToken, verifyDetailToken } from '../_shared/placeToken.ts';
