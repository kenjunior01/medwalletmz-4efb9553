import { describe, expect, it } from 'vitest';
import { sosOwner } from '../../supabase/functions/_shared/sosIdentity';

describe('SOS attribution', () => {
  it('rejects impersonation without a verified session', () => {
    expect(() => sosOwner(null, 'victim')).toThrow('forbidden');
  });
  it('rejects impersonating another signed-in person', () => {
    expect(() => sosOwner('caller', 'victim')).toThrow('forbidden');
  });
  it('allows own alerts and preserves unassigned anonymous alerts', () => {
    expect(sosOwner('caller', 'caller')).toBe('caller');
    expect(sosOwner(null)).toBeNull();
  });
});