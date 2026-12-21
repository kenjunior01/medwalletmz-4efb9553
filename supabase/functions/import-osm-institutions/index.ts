/**
 * import-osm-institutions — Importar instituições de saúde via OpenStreetMap/Nominatim (GRATUITO).
 *
 * Sem API key obrigatória. Cobertura global (inclui Reino Unido, Moçambique, Brasil, Portugal, etc.).
 *
 * Body:
 * {
 *   country_id: 'GB',           // código ISO do país
 *   cities: ['London', 'Manchester'],  // cidades para buscar
 *   entities: ['hospital','pharmacy','clinic','laboratory','doctors','veterinary'],
 *   radiusMeters: 5000,          // raio de busca em torno do centro da cidade (aproximado)
 *   limitPerType: 20,            // limite de resultados por tipo
 *   mode: 'draft' | 'commit',    // draft = só place_proposals; commit = publica direto
 * }
 *
 * Requer autenticação admin.
 */

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.57.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

type OsmEntity = 'hospital' | 'pharmacy' | 'clinic' | 'laboratory' | 'doctors' | 'veterinary';

/**
 * Queries localizadas por país para Nominatim. GB usa inglês, resto usa PT/EN fallback.
 */
const QUERIES_BY_COUNTRY: Record<string, Record<OsmEntity, string>> = {
  GB: {
    hospital: 'hospital',
    pharmacy: 'pharmacy',
    clinic: 'clinic',
    laboratory: 'medical laboratory',
    doctors: "general practitioner",
    veterinary: 'veterinary clinic',
  },
  MZ: {
    hospital: 'hospital',
    pharmacy: 'farmácia',
    clinic: 'clínica médica',
    laboratory: 'laboratório de análises clínicas',
    doctors: 'médico',
    veterinary: 'clínica veterinária',
  },
  BR: {
    hospital: 'hospital',
    pharmacy: 'farmácia drogaria',
    clinic: 'clínica médica',
    laboratory: 'laboratório de análises clínicas',
    doctors: 'médico',
    veterinary: 'clínica veterinária',
  },
  PT: {
    hospital: 'hospital',
    pharmacy: 'farmácia',
    clinic: 'clínica médica',
    laboratory: 'análises clínicas',
    doctors: 'médico',
    veterinary: 'clínica veterinária',
  },
  AO: {
    hospital: 'hospital',
    pharmacy: 'farmácia',
    clinic: 'clínica médica',
    laboratory: 'laboratório de análises',
    doctors: 'médico',
    veterinary: 'clínica veterinária',
  },
  ZA: {
    hospital: 'hospital',
    pharmacy: 'pharmacy',
    clinic: 'medical clinic',
    laboratory: 'medical laboratory',
    doctors: 'general practitioner',
    veterinary: 'veterinary clinic',
  },
  IN: {
    hospital: 'hospital',
    pharmacy: 'pharmacy',
    clinic: 'medical clinic',
    laboratory: 'diagnostic laboratory',
    doctors: 'doctor',
    veterinary: 'veterinary hospital',
  },
};

function queriesFor(countryId: string): Record<OsmEntity, string> {
  return QUERIES_BY_COUNTRY[countryId?.toUpperCase()] ?? QUERIES_BY_COUNTRY.GB;
}

/**
 * Chamada Nominatim com rate limiting respeitando a policy do OSM (1 req/s).
 */
let lastCallTime = 0;
async function nominatimFetch(url: string): Promise<any> {
  const now = Date.now();
  const wait = Math.max(0, 1100 - (now - lastCallTime));
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  lastCallTime = Date.now();

  const res = await fetch(url, {
    headers: {
      'User-Agent': 'MedWallet/1.0 (https://medwalletmz.online; contact@medwalletmz.online)',
      'Accept-Language': 'en,pt',
    },
  });
  if (!res.ok) throw new Error(`Nominatim ${res.status}: ${await res.text()}`);
  return res.json();
}

/**
 * Converter coordenadas para um viewbox aproximado em torno de um ponto central.
 */
function viewBoxAround(lat: number, lng: number, radiusMeters: number): string {
  const degLat = radiusMeters / 111320;
  const degLng = radiusMeters / (111320 * Math.cos((lat * Math.PI) / 180));
  return [lng - degLng, lat - degLat, lng + degLng, lat + degLat].join(',');
}

/**
 * Haversine rápido para filtrar por distância.
 */
function haversineM(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/**
 * Mapear tipo OSM para tipo interno MedWallet.
 */
function osmTypeToFacilityType(type?: string): 'hospital' | 'clinic' | 'pharmacy' | 'laboratory' | 'doctor' | null {
  if (!type) return null;
  const t = type.toLowerCase();
  if (t.includes('hospital')) return 'hospital';
  if (t.includes('pharmacy')) return 'pharmacy';
  if (t.includes('doctor') || t.includes('physician') || t.includes('dentist') || t.includes('general practitioner'))
    return 'doctor';
  if (t.includes('clinic') || t.includes('health_center') || t.includes('centre') || t.includes('veterinary'))
    return 'clinic';
  if (t.includes('laboratory') || t.includes('lab')) return 'laboratory';
  return null;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });

  try {
    // -------- Autenticação admin --------
    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const userClient = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: authHeader } } }
    );
    const { data: claims, error: claimsErr } = await userClient.auth.getClaims(
      authHeader.replace('Bearer ', '')
    );
    if (claimsErr || !claims?.claims?.sub) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const adminClient = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );
    const { data: roles } = await adminClient
      .from('user_roles')
      .select('role')
      .eq('user_id', claims.claims.sub)
      .eq('role', 'admin')
      .maybeSingle();
    if (!roles) {
      return new Response(JSON.stringify({ error: 'forbidden: admin only' }), {
        status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // -------- Params --------
    const {
      country_id = 'GB',
      cities = ['London'],
      entities = ['hospital', 'pharmacy', 'clinic', 'laboratory', 'doctors', 'veterinary'] as OsmEntity[],
      radiusMeters = 5000,
      limitPerType = 20,
      mode = 'draft',
    } = await req.json();

    const QUERIES = queriesFor(country_id);
    const sb = adminClient;

    // Admin existente para owner_id (legacy clinics)
    const { data: adminRow } = await sb
      .from('user_roles')
      .select('user_id')
      .eq('role', 'admin')
      .limit(1)
      .maybeSingle();
    const ownerId = adminRow?.user_id;

    let proposed = 0, createdStores = 0, createdClinics = 0, createdHospitals = 0, createdLabs = 0;
    let skipped = 0;
    const errors: string[] = [];
    const log: string[] = [];

    for (const city of cities as string[]) {
      // Primeiro: geocodificar a cidade para ter coordenadas centrais
      let centerLat: number | null = null;
      let centerLng: number | null = null;
      try {
        const geo = await nominatimFetch(
          `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
            `${city}, ${country_id}`
          )}&limit=1&accept-language=en,pt`
        );
        if (geo && geo[0]) {
          centerLat = parseFloat(geo[0].lat);
          centerLng = parseFloat(geo[0].lon);
        }
      } catch {
        // Se não conseguir geocodificar a cidade, pular
        log.push(`skip city ${city}: não foi possível geocodificar`);
        continue;
      }

      if (!centerLat || !centerLng) {
        log.push(`skip city ${city}: sem coordenadas`);
        continue;
      }

      const viewbox = viewBoxAround(centerLat, centerLng, radiusMeters);

      for (const entity of entities) {
        const query = QUERIES[entity];
        try {
          const data = await nominatimFetch(
            `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
              query
            )}&limit=${limitPerType}&viewbox=${viewbox}&bounded=1&accept-language=en,pt&addressdetails=1`
          );

          if (!Array.isArray(data)) continue;

          for (const item of data) {
            const lat = parseFloat(item.lat);
            const lng = parseFloat(item.lon);
            const dist = haversineM(centerLat, centerLng, lat, lng);
            if (dist > radiusMeters) continue;

            const name = item.display_name?.split(',')[0] || item.name || 'Sem nome';
            const address = item.display_name || null;
            const phone = null; // Nominatim não retorna telefone confiável
            const website = null;
            const image = null;
            const externalId = `${item.osm_type}-${item.osm_id}`;
            const facilityType = osmTypeToFacilityType(item.type ?? item.osm_class);

            // Deduplicação por external_id
            if (externalId) {
              const { data: existing } = await sb
                .from('place_proposals')
                .select('id')
                .eq('external_id', externalId)
                .eq('source', 'openstreetmap')
                .maybeSingle();
              if (existing) {
                skipped++;
                log.push(`dup: ${name} (${city})`);
                continue;
              }
            }

            // Deduplicação por nome + cidade + tipo
            const { data: existingByName } = await sb
              .from('place_proposals')
              .select('id')
              .eq('name', name)
              .eq('city', city)
              .eq('entity_type', facilityType ?? entity)
              .maybeSingle();
            if (existingByName) {
              skipped++;
              log.push(`dup-name: ${name} (${city})`);
              continue;
            }

            // Verificar se já existe publicado
            const tableForType =
              facilityType === 'pharmacy' ? 'stores' : facilityType === 'hospital' ? 'hospitals' :
                facilityType === 'laboratory' ? 'laboratories' : 'clinics';
            const { data: existingPublished } = await sb
              .from(tableForType)
              .select('id')
              .eq('name', name)
              .eq('city', city)
              .maybeSingle();
            if (existingPublished) {
              skipped++;
              log.push(`published-dup: ${name} (${city})`);
              continue;
            }

            const descLabel =
              entity === 'laboratory'
                ? `Laboratório de análises clínicas`
                : entity === 'veterinary'
                  ? `Clínica veterinária`
                  : facilityType === 'hospital'
                    ? 'Hospital'
                    : facilityType === 'clinic'
                      ? 'Clínica médica'
                      : facilityType === 'pharmacy'
                        ? 'Farmácia'
                        : entity;

            const insertPayload = {
              source: 'openstreetmap',
              entity_type: facilityType ?? entity,
              external_id: externalId,
              name,
              address,
              city,
              country_id,
              phone,
              website,
              image_url: image,
              latitude: lat,
              longitude: lng,
              description: descLabel,
              raw_payload: item,
              search_meta: {
                city,
                country_id,
                query,
                osm_type: item.osm_type,
                osm_id: item.osm_id,
                osm_class: item.osm_class,
                imported_at: new Date().toISOString(),
              },
              status: 'pending',
            };

            if (mode === 'commit') {
              // Publicar direto na tabela correta
              if (facilityType === 'pharmacy') {
                const { error } = await sb.from('stores').insert({
                  name, type: 'pharmacy', city, address, image_url: image,
                  latitude: lat, longitude: lng, is_active: true,
                  description: descLabel, rating: 0,
                });
                if (error) { errors.push(`stores ${name}: ${error.message}`); skipped++; }
                else createdStores++;
              } else if (facilityType === 'hospital') {
                const { error } = await sb.from('hospitals').insert({
                  name, city, address, phone, logo_url: image,
                  latitude: lat, longitude: lng, is_active: true, is_verified: false,
                  description: 'Hospital',
                });
                if (error) { errors.push(`hospitals ${name}: ${error.message}`); skipped++; }
                else createdHospitals++;
              } else if (facilityType === 'laboratory') {
                const { error } = await sb.from('laboratories').insert({
                  name, city, address, phone, logo_url: image,
                  latitude: lat, longitude: lng, is_active: true, is_verified: false,
                  description: 'Laboratório',
                });
                if (error) { errors.push(`laboratories ${name}: ${error.message}`); skipped++; }
                else createdLabs++;
              } else {
                if (!ownerId) { skipped++; continue; }
                const { error } = await sb.from('clinics').insert({
                  owner_id: ownerId, name, city, address, phone, logo_url: image,
                  latitude: lat, longitude: lng, is_active: true, is_verified: false,
                  type: facilityType ?? 'clinic', description: descLabel,
                });
                if (error) { errors.push(`clinics ${name}: ${error.message}`); skipped++; }
                else createdClinics++;
              }
            } else {
              // Draft: gravar como proposta para curadoria
              const { error } = await sb.from('place_proposals').insert(insertPayload);
              if (error) { errors.push(`proposal ${name}: ${error.message}`); skipped++; }
              else proposed++;
            }
          }
        } catch (e) {
          errors.push(`${entity} ${city}: ${(e as Error).message}`);
        }
      }
    }

    return new Response(
      JSON.stringify({
        mode,
        country_id,
        cities,
        entities,
        proposed,
        createdStores,
        createdClinics,
        createdHospitals,
        createdLabs,
        skipped,
        errors: errors.slice(0, 30),
        log: log.slice(0, 50),
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (e) {
    return new Response(JSON.stringify({ error: (e as Error).message }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
