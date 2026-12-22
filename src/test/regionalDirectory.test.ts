import { describe, expect, it, vi } from 'vitest';

vi.mock('@/integrations/supabase/client', () => ({ supabase: {} }));

import { detailPathFor, mergeRegionalRows, withinRadius } from '@/lib/regionalDirectory';

describe('regional directory', () => {
  it('keeps the dedicated record and drops older copies of the same institution', () => {
    const merged = mergeRegionalRows('hospital', [
      { table: 'hospitals', rows: [
        { id: 'h1', name: 'Hospital Central de Maputo', city: 'Maputo', legacy_clinic_id: 'c9' },
        { id: 'h2', name: 'Hospital Geral José Macamo', city: 'Maputo' },
      ] },
      { table: 'clinics', rows: [
        { id: 'c9', name: 'HCM antigo', city: 'Maputo', country_id: 'MZ' },
        { id: 'c2', name: 'hospital geral jose macamo ', city: 'maputo', country_id: 'MZ' },
        { id: 'c3', name: 'Hospital Rural de Chókwè', city: 'Chókwè', country_id: 'MZ', latitude: '-24.5' },
      ] },
    ]);
    expect(merged.map(r => r.id).sort()).toEqual(['c3', 'h1', 'h2']);
    expect(merged.find(r => r.id === 'c3')?.latitude).toBe(-24.5);
    expect(merged.every(r => r.type === 'hospital' && r.country_id === 'MZ')).toBe(true);
  });

  it('links each record to a page that exists', () => {
    expect(detailPathFor('hospital', 'hospitals', 'x')).toBe('/health/facilities/x');
    expect(detailPathFor('clinic', 'clinics', 'x')).toBe('/health/facilities/x');
    expect(detailPathFor('pharmacy', 'pharmacies', 'x')).toBe('/pharmacy');
    expect(detailPathFor('clinic', 'medical_clinics', 'x')).toBeUndefined();
  });

  it('applies the radius only when something is nearby', () => {
    const far = [{ distance_km: 9000 }, { distance_km: 9100 }];
    expect(withinRadius(far, 10)).toHaveLength(2);
    expect(withinRadius([{ distance_km: 3 }, { distance_km: 40 }, { distance_km: null }], 10)).toHaveLength(2);
  });
});
