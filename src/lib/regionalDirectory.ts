import { supabase } from '@/integrations/supabase/client';

export type RegionalFacilityType = 'hospital' | 'clinic' | 'laboratory' | 'pharmacy' | 'veterinary';

export interface RegionalFacility {
  id: string;
  name: string;
  type: RegionalFacilityType;
  address?: string;
  city?: string;
  country_id?: string;
  phone?: string;
  website?: string;
  latitude?: number;
  longitude?: number;
  rating?: number;
  is_verified?: boolean;
  is_active?: boolean;
  description?: string;
  image_url?: string;
  google_place_id?: string;
  /** Page that shows this institution, when one exists. */
  detailPath?: string;
}

interface Source {
  table: string;
  fields: string;
  /** false: the table has no country column and holds only home-country records. */
  hasCountry: boolean;
  legacyType?: boolean;
}

/** Country of the dedicated tables that have no country column. */
export const HOME_COUNTRY = 'MZ';
const BASE = 'id,name,description,address,city,phone,website,latitude,longitude,is_verified,is_active,rating';
const LEGACY: Source = { table: 'clinics', fields: BASE + ',country_id,image_url,google_place_id', hasCountry: true, legacyType: true };

/** Dedicated table first, then the older shared table; earlier sources win on duplicates. */
export const REGIONAL_SOURCES: Record<RegionalFacilityType, Source[]> = {
  hospital: [{ table: 'hospitals', fields: BASE + ',legacy_clinic_id', hasCountry: false }, LEGACY],
  clinic: [{ table: 'medical_clinics', fields: BASE + ',legacy_clinic_id', hasCountry: false }, LEGACY],
  laboratory: [{ table: 'laboratories', fields: BASE + ',country_id,legacy_clinic_id', hasCountry: true }, LEGACY],
  pharmacy: [{ table: 'pharmacies', fields: BASE + ',image_url', hasCountry: false }],
  veterinary: [{ table: 'veterinary_clinics', fields: BASE + ',country_id,image_url', hasCountry: true }, LEGACY],
};

const norm = (value: unknown) => String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
const num = (value: unknown) => (value === null || value === undefined || value === '' || Number.isNaN(Number(value)) ? undefined : Number(value));

export function detailPathFor(type: RegionalFacilityType, table: string, id: string): string | undefined {
  if (table === 'hospitals' || table === 'laboratories') return `/health/facilities/${id}`;
  if (table === 'clinics' && type !== 'veterinary') return `/health/facilities/${id}`;
  if (type === 'veterinary') return '/health/veterinary';
  if (type === 'pharmacy') return '/pharmacy';
  return undefined;
}

/** Joins the rows of each source, dropping older copies of the same institution. */
export function mergeRegionalRows(
  type: RegionalFacilityType,
  groups: { table: string; rows: Record<string, any>[] }[],
  fallbackCountry = HOME_COUNTRY,
): RegionalFacility[] {
  const replaced = new Set<string>();
  for (const g of groups) for (const r of g.rows) if (r.legacy_clinic_id) replaced.add(r.legacy_clinic_id);
  const seenIds = new Set<string>();
  const seenNames = new Set<string>();
  const out: RegionalFacility[] = [];
  for (const g of groups) {
    for (const r of g.rows) {
      if (g.table === 'clinics' && replaced.has(r.id)) continue;
      const nameKey = `${norm(r.name)}|${norm(r.city)}`;
      if (seenIds.has(r.id) || seenNames.has(nameKey)) continue;
      seenIds.add(r.id);
      seenNames.add(nameKey);
      out.push({
        id: r.id,
        name: r.name,
        type,
        address: r.address ?? undefined,
        city: r.city ?? undefined,
        country_id: r.country_id ?? fallbackCountry,
        phone: r.phone ?? undefined,
        website: r.website ?? undefined,
        latitude: num(r.latitude),
        longitude: num(r.longitude),
        rating: num(r.rating),
        is_verified: !!r.is_verified,
        is_active: r.is_active !== false,
        description: r.description ?? undefined,
        image_url: r.image_url ?? undefined,
        google_place_id: r.google_place_id ?? undefined,
        detailPath: detailPathFor(type, g.table, r.id),
      });
    }
  }
  return out.sort((a, b) => Number(b.is_verified) - Number(a.is_verified) || (a.name || '').localeCompare(b.name || ''));
}

function sourcesFor(type: RegionalFacilityType, countryId: string): Source[] {
  return REGIONAL_SOURCES[type].filter(s => s.hasCountry || countryId === HOME_COUNTRY);
}

function baseQuery(source: Source, type: RegionalFacilityType, countryId: string, fields: string) {
  let query = (supabase as any).from(source.table).select(fields).eq('is_active', true);
  if (source.hasCountry) query = query.eq('country_id', countryId);
  if (source.legacyType) query = query.eq('type', type);
  return query;
}

export const REGIONAL_PAGE_SIZE = 200;

export async function listRegionalFacilities(opts: {
  type: RegionalFacilityType;
  countryId: string;
  search?: string;
  city?: string;
}): Promise<RegionalFacility[]> {
  const search = opts.search?.trim().replace(/[%_\\]/g, m => `\\${m}`);
  const groups = await Promise.all(sourcesFor(opts.type, opts.countryId).map(async source => {
    let query = baseQuery(source, opts.type, opts.countryId, source.fields);
    if (search) query = query.ilike('name', `%${search}%`);
    if (opts.city) query = query.eq('city', opts.city);
    const { data, error } = await query.order('is_verified', { ascending: false }).order('name').order('id').limit(REGIONAL_PAGE_SIZE);
    if (error) throw error;
    return { table: source.table, rows: (data ?? []) as Record<string, any>[] };
  }));
  return mergeRegionalRows(opts.type, groups, opts.countryId);
}

export async function listRegionalCities(type: RegionalFacilityType, countryId: string): Promise<string[]> {
  const cities = new Set<string>();
  await Promise.all(sourcesFor(type, countryId).map(async source => {
    for (let from = 0; from < 20000; ) {
      const { data, error } = await baseQuery(source, type, countryId, 'id,city')
        .not('city', 'is', null).order('id').range(from, from + 999);
      if (error) throw error;
      const rows = (data ?? []) as { city: string }[];
      rows.forEach(r => r.city?.trim() && cities.add(r.city.trim()));
      if (!rows.length) break;
      from += rows.length;
    }
  }));
  return [...cities].sort((a, b) => a.localeCompare(b));
}

/** The radius only narrows the list when the visitor is actually near some result. */
export function withinRadius<T extends { distance_km?: number | null }>(rows: T[], radiusKm: number): T[] {
  const near = rows.filter(r => r.distance_km != null && r.distance_km <= radiusKm);
  return near.length ? rows.filter(r => r.distance_km == null || r.distance_km <= radiusKm) : rows;
}
