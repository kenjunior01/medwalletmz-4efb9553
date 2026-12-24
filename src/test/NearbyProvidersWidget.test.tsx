import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
const mocks = vi.hoisted(() => ({ user: null as null | { id: string }, route: vi.fn(), coordinates: { latitude: -25.96, longitude: 32.57 }, empty: [] as any[], hospitals: [{ id: 'h1', name: 'Hospital registado', latitude: -25.969, longitude: 32.574 }] }));
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: mocks.user, loading: false }) }));
vi.mock('@/contexts/LocationContext', () => ({ useLocation: () => ({ coordinates: mocks.coordinates, city: 'Maputo', requestLocation: vi.fn(), loading: false }) }));
vi.mock('@/contexts/CountryContext', () => ({ useCountry: () => ({ country: {} }), useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('@/hooks/usePlatformSettings', () => ({ usePlatformSettings: () => ({ settings: {} }) }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: {} }));
vi.mock('@tanstack/react-query', () => ({ useQuery: ({ queryKey }: { queryKey: string[] }) => ({ data: queryKey[0] === 'nearby-hospitals' ? mocks.hospitals : mocks.empty }) }));
vi.mock('@/lib/googleRoutes', () => ({ fetchRouteDistance: mocks.route, haversineKm: () => 1, fmtDuration: () => '5 min' }));
import { NearbyProvidersWidget } from '@/components/home/NearbyProvidersWidget';
describe('Nearby Google routes are opt-in', () => {
 beforeEach(() => { mocks.user = null; mocks.route.mockReset(); mocks.route.mockResolvedValue(null); });
 it('shows registered hospitals for visitors without asking Google', () => {
  render(<MemoryRouter><NearbyProvidersWidget /></MemoryRouter>);
  expect(screen.getByText('Hospital registado')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Entrar para consultar percursos Google' })).toBeTruthy();
  expect(mocks.route).not.toHaveBeenCalled();
 });
 it('only asks for routes after a signed-in user requests them', async () => {
  mocks.user = { id: 'u1' };
  render(<MemoryRouter><NearbyProvidersWidget /></MemoryRouter>);
  expect(mocks.route).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Consultar percursos Google' }));
  await waitFor(() => expect(mocks.route).toHaveBeenCalledTimes(1));
  expect(mocks.route.mock.calls[0][2]).toBe('hospital');
 });
});
