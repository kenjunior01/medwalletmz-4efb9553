import { describe, expect, it } from 'vitest';
import { isUkPlace, providerMessage, searchBody } from '../../supabase/functions/uk-institutions/policy';

describe('UK institution search boundaries', () => {
  it('searches in the UK, in English, with at most 20 results per request', () => {
    const body = searchBody({ locality: 'Belfast', category: 'hospital' });
    expect(body.textQuery).toBe('hospitals in Belfast, United Kingdom');
    expect(body.regionCode).toBe('GB');
    expect(body.languageCode).toBe('en');
    expect(body.pageSize).toBe(20);
    expect(body.locationRestriction.rectangle.low).toEqual({ latitude: 49.8, longitude: -8.3 });
  });
  it('keeps UK results and excludes Ireland or missing country information', () => {
    expect(isUkPlace({ addressComponents: [{ types: ['country'], shortText: 'GB' }] })).toBe(true);
    expect(isUkPlace({ addressComponents: [{ types: ['country'], shortText: 'IE' }] })).toBe(false);
    expect(isUkPlace({})).toBe(false);
  });
  it('only adds pagination when a continuation token is supplied', () => {
    expect(searchBody({ locality: 'London', category: 'pharmacy' })).not.toHaveProperty('pageToken');
    expect(searchBody({ locality: 'London', category: 'pharmacy', pageToken: 'next' }).pageToken).toBe('next');
  });
  it('separates server key restrictions from quota errors', () => {
    expect(providerMessage(403, JSON.stringify({ error: { details: [{ reason: 'API_KEY_SERVICE_BLOCKED' }] } }))).toContain('Places API (New)');
    expect(providerMessage(403, JSON.stringify({ error: { details: [{ reason: 'API_KEY_HTTP_REFERRER_BLOCKED' }] } }))).toContain('server key');
    expect(providerMessage(429, '{}')).toContain('usage limit');
  });
});
