import { describe, expect, it } from 'vitest';
import { managerPanelFor } from '@/lib/managerPanels';
import { savedCountryChoice } from '@/lib/countryChoice';
import { authEventBlocksPage } from '@/lib/authPolicy';

const roles = (...list: string[]) => (role: string) => list.includes(role);
const storage = (initial: Record<string, string>) => {
  const data = { ...initial };
  return { data, getItem: (k: string) => data[k] ?? null, setItem: (k: string, v: string) => { data[k] = v; } };
};

describe('painel de cada gestor', () => {
  it('envia gestores provinciais e regionais para o painel regional', () => {
    expect(managerPanelFor(roles('provincial_manager'))).toBe('/regional');
    expect(managerPanelFor(roles('regional_manager'))).toBe('/regional');
  });
  it('mantém os restantes painéis', () => {
    expect(managerPanelFor(roles('country_manager'))).toBe('/manager');
    expect(managerPanelFor(roles('regional_ceo'))).toBe('/regional-ceo');
    expect(managerPanelFor(roles('admin', 'provincial_manager'))).toBe('/admin');
    expect(managerPanelFor(roles('customer'))).toBeNull();
  });
});

describe('país escolhido', () => {
  it('recupera a escolha guardada pela versão anterior', () => {
    const s = storage({ selectedCountryId: 'GB' });
    expect(savedCountryChoice(s)).toBe('GB');
    expect(s.data.userSelectedCountryId).toBe('GB');
  });
  it('prefere a escolha atual e ignora o país apenas detetado', () => {
    expect(savedCountryChoice(storage({ userSelectedCountryId: 'MZ', selectedCountryId: 'GB' }))).toBe('MZ');
    expect(savedCountryChoice(storage({ selectedCountry: 'GB' }))).toBeNull();
  });
});

describe('eventos de sessão', () => {
  it('não substitui a página quando a mesma sessão é renovada ou atualizada', () => {
    expect(authEventBlocksPage('SIGNED_IN', 'u1', 'u1')).toBe(false);
    expect(authEventBlocksPage('USER_UPDATED', 'u1', 'u1')).toBe(false);
    expect(authEventBlocksPage('SIGNED_OUT', 'u1', null)).toBe(false);
  });
  it('carrega os papéis antes de mostrar páginas a uma nova conta', () => {
    expect(authEventBlocksPage('SIGNED_IN', null, 'u1')).toBe(true);
    expect(authEventBlocksPage('SIGNED_IN', 'u1', 'u2')).toBe(true);
  });
});
