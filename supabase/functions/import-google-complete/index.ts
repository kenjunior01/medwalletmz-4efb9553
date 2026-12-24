/**
 * import-google-complete — Importar TODAS as instituições de saúde do Google Places API
 * para a base de dados do Supabase, com todos os dados (imagens, contatos, horários,
 * website, rating, etc.).
 *
 * Só permite países que estão ativos na plataforma (região configurada).
 * Apenas admin ou country_manager da região pode executar.
 *
 * Body:
 * {
 *   country_id: 'MZ',           // código ISO do país (deve estar ativo)
 *   cities: ['Maputo', 'Matola'], // cidades para buscar (vazio = todas as cidades do país)
 *   entities: ['hospital','pharmacy','clinic','laboratory','veterinary'],
 *   radiusMeters: 5000,          // raio de busca em torno do centro da cidade
 *   limitPerType: 20,            // limite de resultados por tipo/cidade
 *   mode: 'draft' | 'commit',    // draft = só place_proposals; commit = publica direto
 * }
 *
 * Requer autenticação admin ou country_manager da região.
 */

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.57.0';
import { corsHeaders } from 'https://esm.sh/@supabase/supabase-js@2/cors';

type OsmEntity = 'hospital' | 'pharmacy' | 'clinic' | 'laboratory' | 'veterinary';

/**
 * Queries localizadas por país para Google Places API.
 * Usa nomes em inglês + local para melhor cobertura global.
 */
const QUERIES_BY_COUNTRY: Record<string, Record<OsmEntity, string>> = {
  MZ: {
    hospital: 'hospital',
    pharmacy: 'farmácia',
    clinic: 'clínica médica',
    laboratory: 'laboratório de análises clínicas',
    veterinary: 'clínica veterinária',
  },
  BR: {
    hospital: 'hospital',
    pharmacy: 'farmácia drogaria',
    clinic: 'clínica médica',
    laboratory: 'laboratório de análises clínicas',
    veterinary: 'clínica veterinária',
  },
  PT: {
    hospital: 'hospital',
    pharmacy: 'farmácia',
    clinic: 'clínica médica',
    laboratory: 'análises clínicas',
    veterinary: 'clínica veterinária',
  },
  GB: {
    hospital: 'hospital',
    pharmacy: 'pharmacy',
    clinic: 'clinic',
    laboratory: 'medical laboratory',
    veterinary: 'veterinary clinic',
  },
  AO: {
    hospital: 'hospital',
    pharmacy: 'farmácia',
    clinic: 'clínica médica',
    laboratory: 'laboratório de análises',
    veterinary: 'clínica veterinária',
  },
  ZA: {
    hospital: 'hospital',
    pharmacy: 'pharmacy',
    clinic: 'medical clinic',
    laboratory: 'medical laboratory',
    veterinary: 'veterinary clinic',
  },
  IN: {
    hospital: 'hospital',
    pharmacy: 'pharmacy',
    clinic: 'medical clinic',
    laboratory: 'diagnostic laboratory',
    veterinary: 'veterinary hospital',
  },
};

function queriesFor(countryId: string): Record<OsmEntity, string> {
  return QUERIES_BY_COUNTRY[countryId?.toUpperCase()] ?? QUERIES_BY_COUNTRY.BR;
}

/**
 * Mapeia tipo do Google Places para tipo interno MedWallet.
 */
function placesTypeToFacilityType(types?: string[]): OsmEntity | null {
  if (!types || types.length === 0) return null;
  const t = types.join(' ').toLowerCase();
  if (t.includes('hospital')) return 'hospital';
  if (t.includes('pharmacy')) return 'pharmacy';
  if (t.includes('doctor') || t.includes('physician') || t.includes('dentist') || t.includes('general practitioner'))
    return 'clinic';
  if (t.includes('clinic') || t.includes('health_center') || t.includes('centre'))
    return 'clinic';
  if (t.includes('laboratory') || t.includes('lab'))
    return 'laboratory';
  if (t.includes('veterinary')) return 'veterinary';
  return null;
}

/**
 * Formatar horário de abertura do Google Places para texto legível.
 */
function formatOpeningHours(hours?: any): string | null {
  if (!hours?.periods?.length) return null;
  const dayNames = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  const lines: string[] = [];
  for (const p of hours.periods) {
    const open = p.open;
    const close = p.close;
    const day = dayNames[new Date(`2024-01-${(open.day || 1) + 1}`).getDay()] || open.day;
    const openTime = `${String(open.hour).padStart(2, '0')}:${String(open.minute).padStart(2, '0')}`;
    const closeTime = close ? `${String(close.hour).padStart(2, '0')}:${String(close.minute).padStart(2, '0')}` : '24h';
    lines.push(`${day}: ${openTime}–${closeTime}`);
  }
  return lines.join(' | ');
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });

  try {
    // -------- Autenticação admin/manager --------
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

    // Verificar se é admin global OU country_manager da região
    const { data: roles } = await adminClient
      .from('user_roles')
      .select('role, country_id')
      .eq('user_id', claims.claims.sub)
      .in('role', ['admin', 'country_manager']);
    if (!roles || roles.length === 0) {
      return new Response(JSON.stringify({ error: 'forbidden: admin or country_manager required' }), {
        status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const isGlobalAdmin = roles.some((r: any) => r.role === 'admin');
    const managerCountryIds = roles
      .filter((r: any) => r.role === 'country_manager')
      .map((r: any) => r.country_id);

    // -------- Params --------
    const {
      country_id = 'MZ',
      cities = [],
      entities = ['hospital', 'pharmacy', 'clinic', 'laboratory', 'veterinary'] as OsmEntity[],
      radiusMeters = 5000,
      limitPerType = 20,
      mode = 'draft',
    } = await req.json();

    // Segurança: se não é admin global, só pode importar para países que gerencia
    if (!isGlobalAdmin && !managerCountryIds.includes(country_id)) {
      return new Response(JSON.stringify({ error: 'forbidden: you do not manage this region' }), {
        status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Verificar se o país está ativo na plataforma
    const { data: countryRow } = await adminClient
      .from('countries')
      .select('id, name, is_active')
      .eq('id', country_id)
      .maybeSingle();
    if (!countryRow || !countryRow.is_active) {
      return new Response(JSON.stringify({ error: 'Country not active on platform' }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Verificar se Google Maps API key está configurada
    const GOOGLE_MAPS_API_KEY = Deno.env.get('GOOGLE_MAPS_API_KEY') ?? Deno.env.get('VITE_GOOGLE_MAPS_API_KEY');
    if (!GOOGLE_MAPS_API_KEY) {
      return new Response(JSON.stringify({ error: 'Google Maps API key not configured on server' }), {
        status: 503, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const QUERIES = queriesFor(country_id);
    const sb = adminClient;

    // Admin existente para clinics.owner_id (legacy mode)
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

    // Google Places API (New) endpoints
    const SEARCH_TEXT_URL = 'https://places.googleapis.com/v1/places:searchText';
    const SEARCH_NEARBY_URL = 'https://places.googleapis.com/v1/places:searchNearby';
    const DETAILS_URL = (placeId: string) => `https://places.googleapis.com/v1/places/${placeId}`;

    const headers = {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': GOOGLE_MAPS_API_KEY,
      'X-Goog-FieldMask': [
        'places.id',
        'places.displayName',
        'places.formattedAddress',
        'places.location',
        'places.rating',
        'places.userRatingCount',
        'places.googleMapsUri',
        'places.photos',
        'places.primaryType',
        'places.businessStatus',
        'places.nationalPhoneNumber',
        'places.internationalPhoneNumber',
        'places.websiteUri',
        'places.regularOpeningHours',
        'places.currentOpeningHours',
        'places.utcOffsetMinutes',
        'places.accessibilityOptions',
        'places.parkingOptions',
        'places.editorialSummary',
      ].join(','),
    };

    // Helper para buscar detalhes completos de um lugar
    async function getPlaceDetails(placeId: string): Promise<any> {
      const res = await fetch(DETAILS_URL(placeId), {
        headers: {
          ...headers,
          'X-Goog-FieldMask': [
            'id',
            'displayName',
            'formattedAddress',
            'location',
            'internationalPhoneNumber',
            'nationalPhoneNumber',
            'websiteUri',
            'rating',
            'userRatingCount',
            'googleMapsUri',
            'photos',
            'regularOpeningHours',
            'currentOpeningHours',
            'utcOffsetMinutes',
            'accessibilityOptions',
            'parkingOptions',
            'primaryType',
            'businessStatus',
            'editorialSummary',
          ].join(','),
        },
      });
      if (!res.ok) return null;
      return res.json();
    }

    // Para cada cidade (ou todas as cidades do país se não especificado)
    const cityList: string[] = cities.length > 0 ? cities : [country_id];

    for (const city of cityList) {
      // Geocodificar a cidade para ter coordenadas centrais
      let centerLat: number | null = null;
      let centerLng: number | null = null;
      try {
        const geoRes = await fetch(
          `https://places.googleapis.com/v1/places:searchText`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-Goog-Api-Key': GOOGLE_MAPS_API_KEY,
              'X-Goog-FieldMask': 'places.id,places.displayName,places.location',
            },
            body: JSON.stringify({
              textQuery: `${city}, ${country_id}`,
              languageCode: 'pt',
              pageSize: 1,
            }),
          }
        );
        if (geoRes.ok) {
          const geoData = await geoRes.json();
          if (geoData.places?.[0]) {
            centerLat = geoData.places[0].location?.latitude;
            centerLng = geoData.places[0].location?.longitude;
          }
        }
      } catch {
        // Se falhar, pular a cidade
        log.push(`skip city ${city}: não foi possível geocodificar`);
        continue;
      }

      if (!centerLat || !centerLng) {
        log.push(`skip city ${city}: sem coordenadas`);
        continue;
      }

      for (const entity of entities) {
        const query = QUERIES[entity];
        try {
          const searchRes = await fetch(SEARCH_TEXT_URL, {
            method: 'POST',
            headers,
            body: JSON.stringify({
              textQuery: `${query} ${city} ${country_id}`,
              languageCode: 'pt',
              pageSize: limitPerType,
              locationBias: {
                circle: {
                  center: { latitude: centerLat, longitude: centerLng },
                  radius: Math.min(radiusMeters, 50000),
                },
              },
            }),
          });

          if (!searchRes.ok) {
            errors.push(`${entity} ${city}: Google search ${searchRes.status}`);
            continue;
          }

          const searchData = await searchRes.json();
          const places = searchData.places ?? [];

          for (const p of places) {
            const name = p.displayName?.text ?? 'Sem nome';
            const address = p.formattedAddress ?? null;
            const lat = p.location?.latitude ?? null;
            const lng = p.location?.longitude ?? null;
            const phone = p.internationalPhoneNumber ?? p.nationalPhoneNumber ?? null;
            const website = p.websiteUri ?? null;
            const externalId = p.id ?? null;
            const facilityType = placesTypeToFacilityType(p.primaryType) ?? entity;

            // Buscar detalhes completos (photos, hours, etc.)
            let details: any = null;
            if (externalId) {
              details = await getPlaceDetails(externalId);
            }

            const photos = details?.photos?.map((ph: any) => ({
              name: ph.name,
              widthPx: ph.widthPx,
              heightPx: ph.heightPx,
            })) ?? [];

            const openingHours = details?.currentOpeningHours ?? details?.regularOpeningHours;
            const hoursText = formatOpeningHours(openingHours);

            // Deduplicação por external_id (google_place_id)
            if (externalId) {
              const { data: existing } = await sb
                .from('place_proposals')
                .select('id')
                .eq('external_id', externalId)
                .eq('source', 'google_places')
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
              .eq('entity_type', facilityType)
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
              source: 'google_places',
              entity_type: facilityType,
              external_id: externalId,
              name,
              address,
              city,
              country_id,
              phone,
              website,
              image_url: photos[0]?.name ?? null,
              latitude: lat,
              longitude: lng,
              description: descLabel,
              rating: p.rating ?? 0,
              google_place_id: externalId,
              raw_payload: p,
              opening_hours: hoursText,
              photos: photos.length > 0 ? JSON.stringify(photos) : null,
              search_meta: {
                city,
                country_id,
                query,
                google_place_id: externalId,
                imported_at: new Date().toISOString(),
              },
              status: 'pending',
            };

            if (mode === 'commit') {
              // Publicar direto na tabela correta
              if (facilityType === 'pharmacy') {
                const { error } = await sb.from('stores').insert({
                  name, type: 'pharmacy', city, address, image_url: photos[0]?.name ?? null,
                  latitude: lat, longitude: lng, is_active: true,
                  description: descLabel, rating: p.rating ?? 0,
                  phone, website, google_place_id: externalId,
                });
                if (error) { errors.push(`stores ${name}: ${error.message}`); skipped++; }
                else createdStores++;
              } else if (facilityType === 'hospital') {
                const { error } = await sb.from('hospitals').insert({
                  name, city, address, phone, logo_url: photos[0]?.name ?? null,
                  latitude: lat, longitude: lng, is_active: true, is_verified: false,
                  description: 'Hospital', google_place_id: externalId, website,
                });
                if (error) { errors.push(`hospitals ${name}: ${error.message}`); skipped++; }
                else createdHospitals++;
              } else if (facilityType === 'laboratory') {
                const { error } = await sb.from('laboratories').insert({
                  name, city, address, phone, logo_url: photos[0]?.name ?? null,
                  latitude: lat, longitude: lng, is_active: true, is_verified: false,
                  description: 'Laboratório', google_place_id: externalId, website,
                });
                if (error) { errors.push(`laboratories ${name}: ${error.message}`); skipped++; }
                else createdLabs++;
              } else {
                if (!ownerId) { skipped++; continue; }
                const { error } = await sb.from('clinics').insert({
                  owner_id: ownerId, name, city, address, phone, logo_url: photos[0]?.name ?? null,
                  latitude: lat, longitude: lng, is_active: true, is_verified: false,
                  type: facilityType ?? 'clinic', description: descLabel,
                  google_place_id: externalId, website,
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
        cities: cityList,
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
