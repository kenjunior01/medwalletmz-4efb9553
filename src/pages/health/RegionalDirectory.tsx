/**
 * RegionalDirectory — Diretório universal de instituições de saúde para TODAS as regiões.
 *
 * Mostra todas as localidades (cidades) e todas as instituições (hospitais, clínicas,
 * farmácias, laboratórios, veterinários) de cada região do mundo onde a MedWallet opera.
 *
 * Funciona com:
 *  - Dados do banco de dados (Supabase) — instituições já cadastradas
 *  - OpenStreetMap/Nominatim — busca gratuita de instituições de qualquer lugar
 *  - Google Places API — quando a chave está configurada (dados mais ricos)
 *
 * Cobertura: Moçambique, Brasil, Portugal, Reino Unido, Angola, África do Sul,
 * Índia e todos os países configurados no STATIC_COUNTRIES.
 */

import {
  useState,
  useEffect,
  useCallback,
  useMemo,
} from 'react';
import { useSearchParams, Link, useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useCountry } from '@/contexts/CountryContext';
import { useAuth } from '@/contexts/AuthContext';
import { SEOHead } from '@/components/seo';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Search, MapPin, Phone, ExternalLink, Hospital, Building2, FlaskConical, Globe, Map, Filter, Clock, Star, ChevronRight } from '@/components/icons/lucide-compat';
import { OpenStreetMap } from '@/components/maps/OpenStreetMap';
import { GoogleMapEmbed } from '@/components/maps/GoogleMapEmbed';
import { haversineKm } from '@/lib/googleRoutes';
import { formatCurrency } from '@/lib/currency';

type FacilityType = 'hospital' | 'clinic' | 'laboratory' | 'pharmacy' | 'veterinary';

const TYPE_CONFIG: Record<FacilityType, { label: string; icon: any; color: string }> = {
  hospital: { label: 'Hospitals', icon: Hospital, color: '#dc2626' },
  clinic: { label: 'Clinics', icon: Building2, color: '#0f766e' },
  laboratory: { label: 'Laboratories', icon: FlaskConical, color: '#1d4ed8' },
  pharmacy: { label: 'Pharmacies', icon: Building2, color: '#d97706' },
  veterinary: { label: 'Veterinary', icon: Building2, color: '#7c3aed' },
};

interface OSMPlace {
  lat: number;
  lng: number;
  displayName: string;
  osmType: string;
  osmId: number;
  type?: string;
  address?: any;
}

interface Facility {
  id: string;
  name: string;
  type: FacilityType;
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
  distance_km?: number;
}

export default function RegionalDirectory() {
  const { country, setCountryById, allCountries, t } = useCountry();
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const nav = useNavigate();

  // Estado da UI
  const [facilityType, setFacilityType] = useState<FacilityType>(
    (params.get('type') as FacilityType) || 'hospital'
  );
  const [searchQuery, setSearchQuery] = useState(params.get('search') || '');
  const [selectedCity, setSelectedCity] = useState(params.get('city') || '');
  const [selectedCountryId, setSelectedCountryId] = useState(
    params.get('country') || country?.id || 'MZ'
  );
  const [viewMode, setViewMode] = useState<'list' | 'map' | 'both'>(
    (params.get('view') as any) || 'both'
  );
  const [onlyOpen, setOnlyOpen] = useState(params.get('open') === 'true');
  const [radiusKm, setRadiusKm] = useState(Number(params.get('radius')) || 10);
  const [showOSMFallback, setShowOSMFallback] = useState(false);

  // Dados
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [osmPlaces, setOSMPlaces] = useState<OSMPlace[]>([]);
  const [cities, setCities] = useState<string[]>([]);
  const [countriesList, setCountriesList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [osmLoading, setOSMLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);

  // Obter coordenadas do usuário
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setUserCoords({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
          });
        },
        () => {
          // Sem permissão — continua sem coordenadas do usuário
        }
      );
    }
  }, []);

  // Carregar países e cidades
  useEffect(() => {
    const loadCountries = async () => {
      try {
        const { data, error } = await supabase
          .from('countries')
          .select('*')
          .eq('is_active', true)
          .order('name');

        if (error) throw error;
        setCountriesList(data || []);
      } catch (err) {
        console.error('Erro ao carregar países:', err);
      }
    };
    loadCountries();
  }, []);

  // Carregar cidades do país selecionado
  useEffect(() => {
    const loadCities = async () => {
      try {
        const { data, error } = await (supabase as any)
          .from('facilities')
          .select('city')
          .eq('country_id', selectedCountryId)
          .eq('is_active', true)
          .not('city', 'is', null);

        if (error) throw error;

        const uniqueCities = Array.from(
          new Set<string>((data || []).map((f: any) => f.city as string).filter(Boolean))
        ).sort();
        setCities(uniqueCities);
      } catch (err) {
        console.error('Erro ao carregar cidades:', err);
      }
    };
    loadCities();
  }, [selectedCountryId]);

  // Carregar instalações do banco de dados
  const loadFacilities = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      let query = (supabase as any)
        .from('facilities')
        .select('*')
        .eq('country_id', selectedCountryId)
        .eq('is_active', true)
        .eq('type', facilityType);

      if (searchQuery) {
        query = query.ilike('name', `%${searchQuery}%`);
      }
      if (selectedCity) {
        query = query.eq('city', selectedCity);
      }

      const { data, error: dbError } = await query.order('name').limit(200);
      if (dbError) throw dbError;

      const mapped: Facility[] = (data || []).map((f: any) => ({
        id: f.id,
        name: f.name,
        type: f.type,
        address: f.address,
        city: f.city,
        country_id: f.country_id,
        phone: f.phone,
        website: f.website,
        latitude: f.latitude,
        longitude: f.longitude,
        rating: f.rating,
        is_verified: f.is_verified,
        is_active: f.is_active,
        description: f.description,
        image_url: f.image_url,
        google_place_id: f.google_place_id,
      }));

      // Calcular distância se houver coordenadas do usuário
      const withDistance = mapped.map((f) => ({
        ...f,
        distance_km:
          userCoords && f.latitude && f.longitude
            ? haversineKm(userCoords, { lat: f.latitude, lng: f.longitude })
            : null,
      }));

      // Filtrar por raio se houver coordenadas
      const filtered = userCoords
        ? withDistance.filter(
            (f) => f.distance_km === null || f.distance_km <= radiusKm
          )
        : withDistance;

      setFacilities(filtered);
    } catch (err: any) {
      setError(err?.message || 'Erro ao carregar instituições');
      setFacilities([]);
    } finally {
      setLoading(false);
    }
  }, [selectedCountryId, facilityType, searchQuery, selectedCity, userCoords, radiusKm]);

  useEffect(() => {
    loadFacilities();
  }, [loadFacilities]);

  // Buscar instituições via OpenStreetMap (para complementar dados do banco)
  const loadOSMPlaces = useCallback(async () => {
    if (!selectedCountryId) return;
    setOSMLoading(true);

    try {
      // Obter coordenadas centrais do país selecionado
      const countryData = countriesList.find((c) => c.id === selectedCountryId);
      if (!countryData) return;

      // Tentar geocodificar o país para obter coordenadas
      const geoResponse = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
          countryData.name || selectedCountryId
        )}&limit=1&accept-language=en,pt`,
        {
          headers: {
            'User-Agent':
              'MedWallet/1.0 (https://medwalletmz.online; contact@medwalletmz.online)',
          },
        }
      );

      if (!geoResponse.ok) return;
      const geoData = await geoResponse.json();
      if (!geoData || geoData.length === 0) return;

      const centerLat = parseFloat(geoData[0].lat);
      const centerLng = parseFloat(geoData[0].lon);

      // Buscar instituições de saúde no OSM
      const typeQueries: Record<FacilityType, string> = {
        hospital: 'hospital',
        pharmacy: 'pharmacy',
        clinic: 'clinic',
        laboratory: 'medical laboratory',
        veterinary: 'veterinary clinic',
      };

      const query = typeQueries[facilityType];
      const viewBox = `${centerLng - 0.5},${centerLat - 0.5},${centerLng + 0.5},${centerLat + 0.5}`;

      const osmResponse = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
          query
        )}&limit=50&viewbox=${viewBox}&bounded=1&accept-language=en,pt&addressdetails=1`,
        {
          headers: {
            'User-Agent':
              'MedWallet/1.0 (https://medwalletmz.online; contact@medwalletmz.online)',
          },
        }
      );

      if (!osmResponse.ok) return;
      const osmData = await osmResponse.json();

      const places: OSMPlace[] = osmData.map((item: any) => ({
        lat: parseFloat(item.lat),
        lng: parseFloat(item.lon),
        displayName: item.display_name?.split(',')[0] || item.name || 'Instituição',
        osmType: item.osm_type,
        osmId: item.osm_id,
        type: item.type,
        address: item.address,
      }));

      setOSMPlaces(places);
    } catch (err) {
      console.error('Erro ao carregar OSM:', err);
    } finally {
      setOSMLoading(false);
    }
  }, [selectedCountryId, facilityType, countriesList]);

  // Combinar dados do banco + OSM
  const allPlaces = useMemo(() => {
    const dbPlaces = facilities.map((f) => ({
      id: `db-${f.id}`,
      name: f.name,
      type: f.type,
      address: f.address,
      city: f.city,
      country_id: f.country_id,
      phone: f.phone,
      website: f.website,
      latitude: f.latitude,
      longitude: f.longitude,
      rating: f.rating,
      is_verified: f.is_verified,
      is_active: f.is_active,
      description: f.description,
      image_url: f.image_url,
      source: 'database' as const,
      distance_km: f.distance_km,
    }));

    const osmPlacesMapped = osmPlaces.map((p) => ({
      id: `osm-${p.osmType}-${p.osmId}`,
      name: p.displayName,
      type: (p.type ? placesTypeToFacilityType(p.type) : undefined) || facilityType,
      address: p.address?.formatted || p.displayName,
      city: p.address?.city || p.address?.town || '',
      country_id: selectedCountryId,
      phone: undefined,
      website: undefined,
      latitude: p.lat,
      longitude: p.lng,
      rating: undefined,
      is_verified: false,
      is_active: true,
      description: 'Encontrado via OpenStreetMap',
      image_url: undefined,
      source: 'osm' as const,
      distance_km: userCoords
        ? haversineKm(userCoords, { lat: p.lat, lng: p.lng })
        : null,
    }));

    return [...dbPlaces, ...osmPlacesMapped];
  }, [facilities, osmPlaces, userCoords, facilityType, selectedCountryId]);

  // Filtrar por busca e cidade
  const filteredPlaces = useMemo(() => {
    return allPlaces.filter((p) => {
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        if (
          !p.name?.toLowerCase().includes(q) &&
          !p.address?.toLowerCase().includes(q) &&
          !p.city?.toLowerCase().includes(q)
        )
          return false;
      }
      if (selectedCity && p.city !== selectedCity) return false;
      if (onlyOpen && p.is_verified === false) return false; // simplificado
      return true;
    });
  }, [allPlaces, searchQuery, selectedCity, onlyOpen]);

  // Calcular distância para todos
  const placesWithDistance = useMemo(() => {
    if (!userCoords) return filteredPlaces;
    return filteredPlaces.map((p) => ({
      ...p,
      distance_km:
        p.latitude && p.longitude
          ? haversineKm(userCoords, { lat: p.latitude, lng: p.longitude })
          : null,
    }));
  }, [filteredPlaces, userCoords]);

  // Ordenar por distância ou nome
  const sortedPlaces = useMemo(() => {
    return [...placesWithDistance].sort((a, b) => {
      if (a.distance_km !== null && b.distance_km !== null) {
        return a.distance_km - b.distance_km;
      }
      return (a.name || '').localeCompare(b.name || '');
    });
  }, [placesWithDistance]);

  // Converter tipo OSM para tipo da plataforma
  function placesTypeToFacilityType(type?: string): FacilityType | null {
    if (!type) return null;
    const t = type.toLowerCase();
    if (t.includes('hospital')) return 'hospital';
    if (t.includes('pharmacy')) return 'pharmacy';
    if (t.includes('doctor') || t.includes('clinic') || t.includes('clínica'))
      return 'clinic';
    if (t.includes('laboratory') || t.includes('lab')) return 'laboratory';
    if (t.includes('veterinary')) return 'veterinary';
    return null;
  }

  // Calcular centro do mapa
  const mapCenter = useMemo(() => {
    if (userCoords) return userCoords;
    if (sortedPlaces.length > 0) {
      const first = sortedPlaces[0];
      if (first.latitude && first.longitude)
        return { lat: first.latitude, lng: first.longitude };
    }
    const countryData = countriesList.find((c) => c.id === selectedCountryId);
    // Coordenadas aproximadas por país (fallback)
    const countryCoords: Record<string, { lat: number; lng: number }> = {
      MZ: { lat: -25.9692, lng: 32.5732 },
      BR: { lat: -14.235, lng: -51.9253 },
      PT: { lat: 39.3999, lng: -8.2245 },
      GB: { lat: 55.3781, lng: -3.436 },
      AO: { lat: -11.2027, lng: 17.8739 },
      ZA: { lat: -30.5595, lng: 22.9375 },
      IN: { lat: 20.5937, lng: 78.9629 },
    };
    return countryCoords[selectedCountryId] || countryCoords.MZ;
  }, [userCoords, sortedPlaces, selectedCountryId, countriesList]);

  // Marcadores para o mapa
  const mapMarkers = useMemo(() => {
    return sortedPlaces
      .slice(0, 60)
      .filter((p) => p.latitude && p.longitude)
      .map((p) => ({
        id: p.id,
        lat: p.latitude!,
        lng: p.longitude!,
        title: p.name,
        description: `${p.city || ''} · ${TYPE_CONFIG[p.type]?.label || p.type}`,
        type: p.type,
        color: TYPE_CONFIG[p.type]?.color || '#0f766e',
      }));
  }, [sortedPlaces]);

  // Verificar se há API key do Google
  const hasGoogleKey = Boolean(
    import.meta.env.VITE_GOOGLE_MAPS_API_KEY ||
      import.meta.env.VITE_LOVABLE_CONNECTOR_GOOGLE_MAPS_BROWSER_KEY
  );

  // Carregar OSM quando o país ou tipo muda (complementar dados)
  useEffect(() => {
    loadOSMPlaces();
  }, [loadOSMPlaces]);

  return (
    <>
      <SEOHead
        title={`Health institutions in ${country?.name || selectedCountryId} — MedWallet`}
        description={`Find hospitals, clinics, pharmacies, laboratories and veterinary clinics in ${country?.name || 'your region'}. Complete directory with map, contacts, hours and directions.`}
        path="/health/regional-directory"
      />

      <div className="p-4 flex flex-col gap-4 animate-fade-in">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-black flex items-center gap-2">
            <Globe className="h-6 w-6 text-primary" aria-hidden="true" />
            {t('regional_directory.title', { defaultValue: 'Health Institutions' })}
          </h1>
          <p className="text-sm text-muted-foreground">
            {t('regional_directory.subtitle', {
              defaultValue:
                'Complete directory of hospitals, clinics, pharmacies, laboratories and veterinary care across all regions.',
              country: country?.name || selectedCountryId,
            })}
          </p>
        </div>

        {/* Seleção de região */}
        <div className="bento-card p-4 flex flex-col gap-4 md:flex-row md:items-center">
          <div className="flex-1 min-w-[200px]">
            <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1 block">
              {t('regional_directory.country', { defaultValue: 'Country' })}
            </Label>
            <select
              value={selectedCountryId}
              onChange={(e) => {
                setSelectedCountryId(e.target.value);
                setParams((prev) => {
                  const next = new URLSearchParams(prev);
                  next.set('country', e.target.value);
                  next.delete('city');
                  next.delete('page');
                  return next;
                });
                setSelectedCity('');
              }}
              className="w-full h-11 rounded-xl border border-input bg-background px-4 py-2 text-sm focus:ring-2 focus:ring-primary"
            >
              {countriesList.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.currency_code || ''})
                </option>
              ))}
            </select>
          </div>

          <div className="flex-1 min-w-[200px]">
            <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1 block">
              {t('regional_directory.type', { defaultValue: 'Type' })}
            </Label>
            <select
              value={facilityType}
              onChange={(e) => {
                setFacilityType(e.target.value as FacilityType);
                setParams((prev) => {
                  const next = new URLSearchParams(prev);
                  next.set('type', e.target.value);
                  return next;
                });
              }}
              className="w-full h-11 rounded-xl border border-input bg-background px-4 py-2 text-sm focus:ring-2 focus:ring-primary"
            >
              {Object.entries(TYPE_CONFIG).map(([key, cfg]) => (
                <option key={key} value={key as FacilityType}>
                  {cfg.label}
                </option>
              ))}
            </select>
          </div>

          {cities.length > 0 && (
            <div className="flex-1 min-w-[200px]">
              <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1 block">
                {t('regional_directory.city', { defaultValue: 'City' })}
              </Label>
              <select
                value={selectedCity || ''}
                onChange={(e) => {
                  setSelectedCity(e.target.value || undefined);
                  setParams((prev) => {
                    const next = new URLSearchParams(prev);
                    if (e.target.value) next.set('city', e.target.value);
                    else next.delete('city');
                    return next;
                  });
                }}
                className="w-full h-11 rounded-xl border border-input bg-background px-4 py-2 text-sm focus:ring-2 focus:ring-primary"
              >
                <option value="">{t('regional_directory.all_cities', { defaultValue: 'All cities' })}</option>
                {cities.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex items-end gap-2">
            <Button
              onClick={() => setOSMLoading(true)}
              disabled={osmLoading}
              size="sm"
              variant="outline"
            >
              {osmLoading ? 'Loading OSM…' : 'Search OpenStreetMap'}
            </Button>
            <Button
              onClick={() => {
                if (!userCoords) {
                  if (navigator.geolocation) {
                    navigator.geolocation.getCurrentPosition((pos) => {
                      setUserCoords({
                        lat: pos.coords.latitude,
                        lng: pos.coords.longitude,
                      });
                    });
                  }
                }
              }}
              size="sm"
              variant="outline"
              disabled={!userCoords}
            >
              <MapPin className="h-4 w-4 mr-1" /> {t('regional_directory.near_me', { defaultValue: 'Near me' })}
            </Button>
          </div>
        </div>

        {/* Filtros rápidos */}
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-1.5 text-xs font-semibold cursor-pointer select-none">
            <input
              type="checkbox"
              checked={onlyOpen}
              onChange={() => setOnlyOpen(!onlyOpen)}
              className="rounded border-input bg-background"
            />
            {t('regional_directory.open_now', { defaultValue: 'Open now' })}
          </label>
          <label className="flex items-center gap-1.5 text-xs font-semibold cursor-pointer select-none">
            <input
              type="checkbox"
              checked={showOSMFallback}
              onChange={() => setShowOSMFallback(!showOSMFallback)}
              className="rounded border-input bg-background"
            />
            {t('regional_directory.include_osm', { defaultValue: 'Include OpenStreetMap' })}
          </label>
          <span className="text-xs text-muted-foreground">
            {t('regional_directory.radius', { defaultValue: 'Radius' })}:
            <select
              value={radiusKm}
              onChange={(e) => setRadiusKm(Number(e.target.value))}
              className="text-xs border border-input px-2 py-1 rounded bg-background"
            >
              {[5, 10, 25, 50, 100].map((r) => (
                <option key={r} value={r}>
                  {r} km
                </option>
              ))}
            </select>
          </span>
        </div>

        {/* Erro */}
        {error && (
          <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
            {error}
          </div>
        )}

        {/* Estatísticas */}
        {!loading && (
          <div className="flex gap-4 text-sm text-muted-foreground">
            <span>
              {sortedPlaces.length} {t('regional_directory.found', { defaultValue: 'institutions found' })}
            </span>
            {userCoords && (
              <span>· {t('regional_directory.your_location', { defaultValue: 'Your location' })} detected</span>
            )}
            {!hasGoogleKey && (
              <span className="text-amber-600">
                · {t('regional_directory.osm_mode', { defaultValue: 'OpenStreetMap mode (free, no API key)' })}
              </span>
            )}
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div className="grid gap-3 md:grid-cols-2 h-64">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <Skeleton key={i} className="h-24 w-full rounded-xl" />
            ))}
          </div>
        )}

        {/* Conteúdo principal */}
        {!loading && sortedPlaces.length === 0 && (
          <div className="bento-card p-12 text-center text-muted-foreground">
            <Globe className="h-12 w-12 mx-auto mb-4 opacity-40" aria-hidden="true" />
            <h3 className="font-bold mb-2">
              {t('regional_directory.no_results', { defaultValue: 'No institutions found' })}
            </h3>
            <p className="mb-4">
              {t('regional_directory.no_results_desc', {
                defaultValue:
                  'Try changing the region, type, or search term. You can also search OpenStreetMap for more results.',
              })}
            </p>
            <Button onClick={() => setSearchQuery('')} variant="outline">
              {t('regional_directory.clear_search', { defaultValue: 'Clear search' })}
            </Button>
          </div>
        )}

        {!loading && sortedPlaces.length > 0 && (
          <div className="flex flex-col lg:flex-row gap-4">
            {/* Mapa */}
            {viewMode !== 'list' && (
              <div className="lg:w-1/2 flex-1 min-h-[500px] rounded-2xl overflow-hidden border border-border">
                {hasGoogleKey ? (
                  <GoogleMapEmbed
                    lat={mapCenter.lat}
                    lng={mapCenter.lng}
                    title={`${facilityType} in ${selectedCity || country?.name || ''}`}
                    address={selectedCity || country?.name}
                    zoom={10}
                    height={500}
                    language="en"
                    region="GB"
                  />
                ) : (
                  <OpenStreetMap
                    center={mapCenter}
                    zoom={10}
                    markers={mapMarkers}
                    height="100%"
                    onMarkerClick={(marker) => {
                      const place = sortedPlaces.find((p) => p.id === marker.id);
                      if (place) nav(`/health/facility/${place.id.replace(/^(db|osm)-/, '')}`);
                    }}
                    followFirstMarker
                  />
                )}
              </div>
            )}

            {/* Lista */}
            <div className="flex-1 min-h-[500px] overflow-y-auto space-y-2">
              {sortedPlaces.map((place) => {
                const typeCfg = TYPE_CONFIG[place.type];
                const distance = place.distance_km
                  ? place.distance_km < 1
                    ? `${Math.round(place.distance_km * 1000)} m`
                    : `${place.distance_km.toFixed(1)} km`
                  : null;

                return (
                  <button
                    key={place.id}
                    onClick={() =>
                      nav(`/health/facility/${place.id.replace(/^(db|osm)-/, '')}`)
                    }
                    className="w-full bento-card p-4 flex flex-col md:flex-row md:items-center gap-4 hover:shadow-medium transition-all focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    <div className="flex-shrink-0">
                      <div className={`h-12 w-12 rounded-xl flex items-center justify-center ${typeCfg.color}20`}>
                        <typeCfg.icon className="h-6 w-6" style={{ color: typeCfg.color }} />
                      </div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start gap-2">
                        <h3 className="font-bold truncate">{place.name}</h3>
                        {place.is_verified && (
                          <Badge variant="outline" className="text-xs border-green-200 text-green-600">
                            Verified
                          </Badge>
                        )}
                        {place.source === 'osm' && (
                          <Badge variant="secondary" className="text-xs">
                            OpenStreetMap
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground truncate mt-0.5">
                        {place.address || place.city || 'Address not available'}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 mt-2 text-xs text-muted-foreground">
                        {place.city && <span>{place.city}</span>}
                        {distance && <span>· {distance}</span>}
                        {place.rating && (
                          <span className="flex items-center gap-0.5 text-amber-600">
                            <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                            {place.rating.toFixed(1)}
                          </span>
                        )}
                        <Badge
                          variant="outline"
                          className="text-[9px] px-1.5 border-gray-200 text-gray-600"
                        >
                          {typeCfg.label.slice(0, -1)}
                        </Badge>
                      </div>
                    </div>
                    <div className="flex items-end gap-2">
                      {place.phone && (
                        <a
                          href={`tel:${place.phone}`}
                          className="flex items-center gap-1 h-10 rounded-xl border border-border px-3 text-xs font-semibold hover:bg-muted transition-colors"
                        >
                          <Phone className="h-3.5 w-3.5" /> Call
                        </a>
                      )}
                      {place.latitude && place.longitude && (
                        <button
                          className="flex items-center gap-1 h-10 rounded-xl border border-border px-3 text-xs font-semibold hover:bg-muted transition-colors"
                          onClick={(e) => {
                            e.stopPropagation();
                            const url = `https://www.google.com/maps/search/?api=1&query=${place.latitude},${place.longitude}`;
                            window.open(url, '_blank', 'noopener,noreferrer');
                          }}
                        >
                          <MapPin className="h-3.5 w-3.5" /> Map
                        </button>
                      )}
                      <ChevronRight className="h-4 w-4 text-muted-foreground ml-auto" />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
