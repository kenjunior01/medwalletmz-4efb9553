import { describe, expect, it } from 'vitest';
import { shouldRenderApiNotFound } from './apiRoutePolicy';

describe('API route policy', () => {
  it('rejects known API prefixes', () => {
    expect(shouldRenderApiNotFound('/api/status')).toBe(true);
    expect(shouldRenderApiNotFound('/graphql')).toBe(true);
    expect(shouldRenderApiNotFound('/server-status')).toBe(true);
  });

  it('does not reject application routes', () => {
    expect(shouldRenderApiNotFound('/health/records')).toBe(false);
    expect(shouldRenderApiNotFound('/profile')).toBe(false);
  });
});
