import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { currentUser } from '../_shared/requestAuth.ts';

type WeatherResponse = {
  current?: Record<string, unknown>;
};

const json = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
  });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);
  if (!await currentUser(req)) return json({ error: 'unauthorized' }, 401);

  let input: unknown;
  try {
    input = await req.json();
  } catch {
    return json({ error: 'invalid_json' }, 400);
  }

  if (!isCoordinateInput(input)) return json({ error: 'invalid_coordinates' }, 400);
  const latitude = typeof input.latitude === 'number' ? input.latitude : Number.NaN;
  const longitude = typeof input.longitude === 'number' ? input.longitude : Number.NaN;
  if (
    !Number.isFinite(latitude) || latitude < -90 || latitude > 90
    || !Number.isFinite(longitude) || longitude < -180 || longitude > 180
  ) {
    return json({ error: 'invalid_coordinates' }, 400);
  }

  const roundedLatitude = (Math.round(latitude * 100) / 100).toFixed(2);
  const roundedLongitude = (Math.round(longitude * 100) / 100).toFixed(2);
  const [airResult, weatherResult] = await Promise.allSettled([
    fetchCurrent(
      `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${roundedLatitude}&longitude=${roundedLongitude}&current=european_aqi,pm10,pm2_5`,
      'air quality',
    ),
    fetchCurrent(
      `https://api.open-meteo.com/v1/forecast?latitude=${roundedLatitude}&longitude=${roundedLongitude}&current=temperature_2m,weather_code,relative_humidity_2m`,
      'weather',
    ),
  ]);

  if (airResult.status === 'rejected') {
    console.warn('Regional air-quality source unavailable.');
  }
  if (weatherResult.status === 'rejected') {
    console.warn('Regional weather source unavailable.');
  }

  const now = Date.now();
  const air = airResult.status === 'fulfilled' ? airResult.value.current : undefined;
  const weather = weatherResult.status === 'fulfilled' ? weatherResult.value.current : undefined;
  const airTimestamp = recentTimestamp(air?.time, now) ? String(air?.time) : null;
  const weatherTimestamp = recentTimestamp(weather?.time, now) ? String(weather?.time) : null;
  const aqi = airTimestamp ? finiteNumber(air?.european_aqi) : null;
  const temp = weatherTimestamp ? finiteNumber(weather?.temperature_2m) : null;

  if (aqi === null && temp === null) {
    return json({ error: 'environmental_data_unavailable' }, 503);
  }

  const category = aqi === null
    ? 'Indisponível'
    : aqi <= 20 ? 'Muito bom'
      : aqi <= 40 ? 'Bom'
        : aqi <= 60 ? 'Moderado'
          : aqi <= 80 ? 'Ruim'
            : 'Muito ruim';
  const alerts: Array<{ type: string; message: string }> = [];
  let recommendation = 'Leituras ambientais recebidas. Consulta as medições acima; não substituem orientação médica.';

  if (temp !== null && temp > 32) {
    recommendation = 'Está muito calor. Evita exposição solar direta e bebe água.';
    alerts.push({ type: 'heat', message: 'Temperatura elevada na previsão local.' });
  } else if (temp !== null && temp < 12) {
    recommendation = 'A temperatura está baixa. Considera agasalhar-te.';
    alerts.push({ type: 'cold', message: 'Temperatura baixa na previsão local.' });
  }
  if (aqi !== null && aqi > 80) {
    recommendation = 'A qualidade do ar está reduzida. Pessoas sensíveis devem limitar esforço ao ar livre.';
    alerts.push({ type: 'air', message: `Índice europeu de qualidade do ar: ${Math.round(aqi)}.` });
  }

  return json({
    aqi: aqi === null ? null : Math.round(aqi),
    category,
    temp: temp === null ? null : Math.round(temp * 10) / 10,
    condition: weatherTimestamp ? describeWeatherCode(weather?.weather_code) : 'Indisponível',
    recommendation,
    alerts,
    source: 'Open-Meteo',
    retrievedAt: new Date(now).toISOString(),
    sourceTimestamps: { airQuality: airTimestamp, weather: weatherTimestamp },
    status: aqi !== null && temp !== null ? 'success' : 'partial',
  });
});

async function fetchCurrent(url: string, source: string): Promise<WeatherResponse> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6000);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) throw new Error(`${source} HTTP ${response.status}`);
    return await response.json() as WeatherResponse;
  } finally {
    clearTimeout(timeout);
  }
}

function finiteNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function isCoordinateInput(value: unknown): value is { latitude: unknown; longitude: unknown } {
  return typeof value === 'object'
    && value !== null
    && !Array.isArray(value)
    && 'latitude' in value
    && 'longitude' in value;
}

function recentTimestamp(value: unknown, now: number): boolean {
  if (typeof value !== 'string') return false;
  const timestamp = Date.parse(value);
  return Number.isFinite(timestamp) && timestamp <= now + 15 * 60_000 && now - timestamp <= 3 * 60 * 60_000;
}

function describeWeatherCode(value: unknown): string {
  const code = finiteNumber(value);
  if (code === null) return 'Indisponível';
  if (code === 0) return 'Céu limpo';
  if ([1, 2, 3].includes(code)) return 'Parcialmente nublado';
  if ([45, 48].includes(code)) return 'Nevoeiro';
  if ([51, 53, 55, 56, 57].includes(code)) return 'Chuvisco';
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return 'Chuva';
  if ([71, 73, 75, 77, 85, 86].includes(code)) return 'Neve';
  if ([95, 96, 99].includes(code)) return 'Trovoada';
  return 'Indisponível';
}
