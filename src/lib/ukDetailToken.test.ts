import { describe, expect, it } from 'vitest';
import { signDetailToken, verifyDetailToken } from '../../supabase/functions/uk-institutions/policy';

describe('UK institution detail pass', () => {
  const now = Date.UTC(2026, 11, 18);
  it('opens details only for the place and user it was issued to', async () => {
    const token = await signDetailToken('secret', 'user-a', 'place-1', now);
    expect(token).toMatch(/^\d{10}\.[A-Za-z0-9_-]{43}$/);
    expect(await verifyDetailToken('secret', 'user-a', 'place-1', token, now)).toBe(true);
    expect(await verifyDetailToken('secret', 'user-a', 'place-2', token, now)).toBe(false);
    expect(await verifyDetailToken('secret', 'user-b', 'place-1', token, now)).toBe(false);
    expect(await verifyDetailToken('other', 'user-a', 'place-1', token, now)).toBe(false);
  });
  it('expires after thirty minutes and rejects altered passes', async () => {
    const token = await signDetailToken('secret', 'user-a', 'place-1', now);
    expect(await verifyDetailToken('secret', 'user-a', 'place-1', token, now + 31 * 60 * 1000)).toBe(false);
    const later = `${Number(token.split('.')[0]) + 3600}.${token.split('.')[1]}`;
    expect(await verifyDetailToken('secret', 'user-a', 'place-1', later, now)).toBe(false);
    expect(await verifyDetailToken('secret', 'user-a', 'place-1', 'invalid', now)).toBe(false);
  });
});
