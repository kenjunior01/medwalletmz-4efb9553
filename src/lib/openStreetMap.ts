/**
 * OpenStreetMap / Nominatim — alternativa gratuita ao Google Maps Platform.
 *
 * Sem API key obrigatória (rate limiting padrão: 1 req/s, respeitar policy do OSM).
 * Cobertura global incluindo Reino Unido, Moçambique, Brasil, Portugal e todos os países
 * onde a MedWallet opera.
 *
 * Usado para:
 * - Geocodificação (morada → coordenadas)
 * - Reverse geocodificação (coordenadas → morada)
 * - Busca de instituições de saúde (hospitais, farmácias, clínicas, laboratórios)
 * - Detalhes de um lugar (OSM ID → dados completos)
 */

const NOMINATIM_BASE = 'https://nominatim.openstreetmap.org';
const USER_AGENT = 'MedWallet/1.0 (https://medwalletmz.online; contact@medwalletmz.online)';

const requestCache = new Map<string, any>();

/**
 * Helper para chamadas Nominatim com cache simples e User-Agent obrigatório.
 */
async function nominatimRequest<T>(
  path: string,
  params: Record<string, string | number>,
): Promise<T> {
  const cacheKey = path + JSON.stringify(params);
  if (requestCache.has(cacheKey)) {
    return requestCache.get(cacheKey);
  }

  const url = new URL(`${NOMINATIM_BASE}${path}`);
  url.searchParams.set('format', 'json');
  url.searchParams.set('accept-language', 'en,pt');
  url.searchParams.set('addressdetails', '1');
  for (const [k, v] of Object.entries(params)) {
    url.searchParams.set(k, String(v));
  }

  // Rate limiting: garantir mínimo 1s entre chamadas
  const now = Date.now();
  const last = (nominatimRequest as any).lastCallTime ?? 0;
  const wait = Math.max(0, 1000 - (now - last));
  if (wait > 0) {
    await new Promise((r) => setTimeout(r, wait));
  }
  (nominatimRequest as any).lastCallTime = Date.now();

  const res = await fetch(url.toString(), {
    headers: { 'User-Agent': USER_AGENT },
  });
  if (!res.ok) {
    throw new Error(`Nominatim error: ${res.status} ${res.statusText}`);
  }
  const data = await res.json();
  requestCache.set(cacheKey, data);
  return data as T;
}

/**
 * Resultado de geocodificação normalizado.
 */
export interface OsmGeocodeResult {
  lat: number;
  lng: number;
  displayName: string;
  osmType: string;
  osmId: number;
  osmClass?: string;
  osmTypeValue?: string;
  address?: {
    houseNumber?: string;
    road?: string;
    suburb?: string;
    city?: string;
    state?: string;
    postcode?: string;
    country?: string;
    countryCode?: string;
  };
  type?: string; // 'hospital', 'pharmacy', 'clinic', etc.
}

/**
 * Geocodificação: texto (morada ou nome) → coordenadas.
 */
export async function geocodeOsm(
  query: string,
  options: { countryCodes?: string[]; limit?: number; viewBox?: string } = {},
): Promise<OsmGeocodeResult[]> {
  const data = await nominatimRequest<any[]>('/search', {
    q: query,
    limit: options.limit ?? 10,
    ...(options.countryCodes ? { countrycodes: options.countryCodes.join(',') } : {}),
    ...(options.viewBox ? { viewbox: options.viewBox, bounded: 1 } : {}),
  });

  return data.map((item: any) => ({
    lat: parseFloat(item.lat),
    lng: parseFloat(item.lon),
    displayName: item.display_name,
    osmType: item.osm_type,
    osmId: item.osm_id,
    osmClass: item.osm_class,
    osmTypeValue: item.osm_type_value,
    type: item.type,
    address: item.address,
  }));
}

/**
 * Reverse geocodificação: coordenadas → morada legível.
 */
export async function reverseGeocodeOsm(
  lat: number,
  lng: number,
): Promise<OsmGeocodeResult | null> {
  const data = await nominatimRequest<any>('/reverse', {
    lat: lat.toFixed(6),
    lon: lng.toFixed(6),
    zoom: 18,
  });
  if (!data) return null;
  return {
    lat: parseFloat(data.lat),
    lng: parseFloat(data.lon),
    displayName: data.display_name,
    osmType: data.osm_type,
    osmId: data.osm_id,
    osmClass: data.osm_class,
    osmTypeValue: data.osm_type_value,
    type: data.type,
    address: data.address,
  };
}

/**
 * Tipos de amenity do OpenStreetMap relacionados com saúde.
 */
export const HEALTH_AMENITIES = [
  'hospital',
  'clinic',
  'pharmacy',
  'doctors',
  'dentist',
  'laboratory',
  'veterinary',
] as const;

/**
 * Busca instituições de saúde próximas de uma coordenada usando Nominatim.
 * Retorna resultados normalizados para usar na plataforma.
 */
export async function searchHealthNearbyOsm(
  lat: number,
  lng: number,
  options: {
    radiusMeters?: number;
    types?: (typeof HEALTH_AMENITIES)[number][];
    limit?: number;
    countryCodes?: string[];
  } = {},
): Promise<OsmGeocodeResult[]> {
  const radius = options.radiusMeters ?? 5000;
  const types = options.types ?? ['hospital', 'pharmacy', 'clinic', 'doctors'];
  const limit = options.limit ?? 50;

  const results: OsmGeocodeResult[] = [];

  // Nominatim não suporta busca por raio diretamente; usamos search com viewbox aproximado.
  // Calculamos um viewbox simples em torno do ponto central (graus ≈ metros/111320).
  const degLat = radius / 111320;
  const degLng = radius / (111320 * Math.cos((lat * Math.PI) / 180));
  const viewbox = [
    lng - degLng,
    lat - degLat,
    lng + degLng,
    lat + degLat,
  ].join(',');

  for (const type of types) {
    try {
      const data = await nominatimRequest<any[]>('/search', {
        q: type,
        format: 'json',
        limit: Math.ceil(limit / types.length),
        viewbox,
        bounded: 1,
        countrycodes: options.countryCodes?.join(','),
        'accept-language': 'en,pt',
        addressdetails: '1',
      });

      for (const item of data) {
        const itemLat = parseFloat(item.lat);
        const itemLng = parseFloat(item.lon);
        // Filtrar por distância aproximada (Haversine rápido)
        const dLat = ((itemLat - lat) * Math.PI) / 180;
        const dLng = ((itemLng - lng) * Math.PI) / 180;
        const a =
          Math.sin(dLat / 2) ** 2 +
          Math.cos((lat * Math.PI) / 180) *
            Math.cos((itemLat * Math.PI) / 180) *
            Math.sin(dLng / 2) ** 2;
        const distM = 6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        if (distM <= radius) {
          results.push({
            lat: itemLat,
            lng: itemLng,
            displayName: item.display_name,
            osmType: item.osm_type,
            osmId: item.osm_id,
            osmClass: item.osm_class,
            osmTypeValue: item.osm_type_value,
            type: item.type,
            address: item.address,
          });
        }
      }
    } catch {
      // Ignorar falhas de um tipo específico e continuar com os outros
    }
  }

  // Ordenar por proximidade
  results.sort((a, b) => {
    const dA = Math.hypot(a.lat - lat, a.lng - lng);
    const dB = Math.hypot(b.lat - lat, b.lng - lng);
    return dA - dB;
  });

  return results.slice(0, limit);
}

/**
 * Obtém detalhes de um lugar pelo OSM ID (lookup reverso simples).
 */
export async function getOsmPlaceDetails(
  osmType: string,
  osmId: number,
): Promise<OsmGeocodeResult | null> {
  try {
    const data = await nominatimRequest<any>(`/lookup`, {
      osm_type: osmType,
      osm_id: osmId,
      format: 'json',
      addressdetails: '1',
    });
    if (!data || data.length === 0) return null;
    const item = data[0];
    return {
      lat: parseFloat(item.lat),
      lng: parseFloat(item.lon),
      displayName: item.display_name,
      osmType: item.osm_type,
      osmId: item.osm_id,
      osmClass: item.osm_class,
      osmTypeValue: item.osm_type_value,
      type: item.type,
      address: item.address,
    };
  } catch {
    return null;
  }
}

/**
 * Normaliza um tipo OSM para o tipo interno da MedWallet.
 */
export function osmTypeToFacilityType(
  type: string | undefined,
): 'hospital' | 'clinic' | 'pharmacy' | 'laboratory' | 'doctor' | null {
  if (!type) return null;
  const t = type.toLowerCase();
  if (t.includes('hospital')) return 'hospital';
  if (t.includes('pharmacy')) return 'pharmacy';
  if (t.includes('doctor') || t.includes('physician') || t.includes('dentist')) return 'doctor';
  if (t.includes('clinic') || t.includes('health_center') || t.includes('centre')) return 'clinic';
  if (t.includes('laboratory') || t.includes('lab')) return 'laboratory';
  if (t.includes('veterinary')) return 'clinic';
  return null;
}

export default {
  geocodeOsm,
  reverseGeocodeOsm,
  searchHealthNearbyOsm,
  getOsmPlaceDetails,
  osmTypeToFacilityType,
  HEALTH_AMENITIES,
};
