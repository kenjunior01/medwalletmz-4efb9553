import { describe, expect, it } from 'vitest';
import { matchesInternalCredential } from '../../supabase/functions/_shared/credentialChecks';

describe('internal notification credentials', () => {
  it('rejects a forged service role claim', () => {
    const forged = 'Bearer e30.eyJyb2xlIjoic2VydmljZV9yb2xlIn0.fake';
    expect(matchesInternalCredential(forged, 'test-private-credential')).toBe(false);
  });
  it('fails closed when the server credential is missing', () => {
    expect(matchesInternalCredential('Bearer anything', undefined)).toBe(false);
  });
  it('only accepts the exact server credential', () => {
    expect(matchesInternalCredential('Bearer test-private-credential', 'test-private-credential')).toBe(true);
    expect(matchesInternalCredential('Bearer different', 'test-private-credential')).toBe(false);
  });
});