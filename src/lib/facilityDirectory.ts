import { supabase } from '@/integrations/supabase/client';

export type FacilityType = 'clinic' | 'hospital' | 'laboratory';
export const PUBLIC_FACILITY_FIELDS = 'id,name,description,address,city,phone,email,website,logo_url,latitude,longitude,is_verified,is_active,rating';

export function facilityTable(type: FacilityType) {
  return type === 'hospital' ? 'hospitals' : type === 'laboratory' ? 'laboratories' : 'clinics';
}

export function mergeFacilities(native: Record<string, any>[], legacy: Record<string, any>[], type: FacilityType): Record<string, any>[] {
  const replaced = new Set(native.map(row => row.legacy_clinic_id).filter(Boolean));
  const ids = new Set(native.map(row => row.id));
  return [...native, ...legacy.filter(row => !replaced.has(row.id) && !ids.has(row.id))]
    .map(row => ({ ...row, type }));
}

/** Tabelas sem coluna de país guardam apenas instituições de Moçambique. */
const HOME_COUNTRY = 'MZ';
const TABLES_WITH_COUNTRY = new Set(['clinics', 'laboratories']);

export async function listFacilities(type: FacilityType, city?: string, countryId?: string): Promise<Record<string, any>[]> {
  const sb = supabase as any;
  const table = facilityTable(type);
  const byCountry = (q: any, t: string) => !countryId ? q : TABLES_WITH_COUNTRY.has(t) ? q.eq('country_id', countryId) : q;
  const nativeHidden = Boolean(countryId) && !TABLES_WITH_COUNTRY.has(table) && countryId !== HOME_COUNTRY;
  const fields = PUBLIC_FACILITY_FIELDS + (table !== 'clinics' ? ',legacy_clinic_id' : ',image_url,google_place_id');
  let query = byCountry(sb.from(table).select(fields).eq('is_active', true), table);
  if (table === 'clinics') query = query.eq('type', type);
  if (city) query = query.eq('city', city);
  const { data, error } = nativeHidden ? { data: [], error: null }
    : await query.order('is_verified', { ascending: false }).order('name').order('id').limit(100);
  if (error) throw error;
  if (table === 'clinics') return mergeFacilities(data ?? [], [], type);
  let legacyQuery = byCountry(sb.from('clinics').select(PUBLIC_FACILITY_FIELDS + ',image_url,google_place_id')
    .eq('is_active', true).eq('type', type), 'clinics');
  if (city) legacyQuery = legacyQuery.eq('city', city);
  const { data: legacy, error: legacyError } = await legacyQuery.order('name').order('id').limit(100);
  if (legacyError) throw legacyError;
  return mergeFacilities(data ?? [], legacy ?? [], type);
}

export async function getFacility(id: string): Promise<Record<string, any> | null> {
  const sb = supabase as any;
  for (const type of ['clinic', 'hospital', 'laboratory'] as const) {
    const table = facilityTable(type);
    const { data, error } = await sb.from(table)
      .select(PUBLIC_FACILITY_FIELDS + (table === 'clinics' ? ',type,image_url,google_place_id' : ',legacy_clinic_id'))
      .eq('id', id).maybeSingle();
    if (error) throw error;
    if (data && typeof data === 'object') return { ...(data as Record<string, any>), type: (data as any).type ?? type };
  }
  return null;
}
