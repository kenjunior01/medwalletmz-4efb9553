import { beforeEach, describe, expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({ getSession: vi.fn(), invoke: vi.fn(), warn: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { auth: { getSession: mocks.getSession }, functions: { invoke: mocks.invoke } } }));
vi.mock('@/lib/logger', () => ({ logger: { warn: mocks.warn } }));
import { healthcareGoogle, GoogleSignInRequiredError } from '@/lib/healthcareGoogle';
import { fetchRouteDistance } from '@/lib/googleRoutes';
describe('Google session boundary', () => {
  beforeEach(() => vi.resetAllMocks());
  it('does not send a Google request for a visitor', async () => {
    mocks.getSession.mockResolvedValue({ data: { session: null }, error: null });
    await expect(healthcareGoogle({ action: 'search', query: 'hospital' })).rejects.toBeInstanceOf(GoogleSignInRequiredError);
    expect(mocks.invoke).not.toHaveBeenCalled();
  });
  it('keeps route fallback quiet when there is no session', async () => {
    mocks.getSession.mockResolvedValue({ data: { session: null }, error: null });
    expect(await fetchRouteDistance({ lat: 0, lng: 0 }, { lat: 1, lng: 1 }, 'hospital', 'h1')).toBeNull();
    expect(mocks.invoke).not.toHaveBeenCalled();
    expect(mocks.warn).not.toHaveBeenCalled();
  });
  it('allows an explicit request with a session', async () => {
    mocks.getSession.mockResolvedValue({ data: { session: { user: { id: 'u1' } } }, error: null });
    mocks.invoke.mockResolvedValue({ data: { places: [] }, error: null });
    const body = { action: 'search', query: 'hospital' };
    expect(await healthcareGoogle(body)).toEqual({ places: [] });
    expect(mocks.invoke).toHaveBeenCalledWith('healthcare-places', { body });
  });
});