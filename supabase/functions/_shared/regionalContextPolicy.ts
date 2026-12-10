export type RegionalStatus = 'available' | 'partial' | 'unavailable' | 'authentication_required' | 'invalid_location' | 'emergency_skipped';
export type SourceStatus = 'available' | 'unavailable' | 'stale';
export interface RegionalLocation { latitude: number; longitude: number; city: string }
export interface RegionalContext {
  status: RegionalStatus;
  city: string;
  approximate: true;
  checked_at: string;
  weather?: { temperature_c: number | null; feels_like_c: number | null; humidity_percent: number | null; uv_index: number | null };
  air?: { index: number; code: string };
  pollen?: { type: string; index: number }[];
  sources: { kind: 'weather' | 'air' | 'pollen'; status: SourceStatus; observed_at?: string; reason?: string }[];
}

export function regionalLocation(value: unknown): RegionalLocation | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const v = value as Record<string, unknown>;
  if (typeof v.latitude !== 'number' || !Number.isFinite(v.latitude) || Math.abs(v.latitude) > 90
    || typeof v.longitude !== 'number' || !Number.isFinite(v.longitude) || Math.abs(v.longitude) > 180) return null;
  // Only a regional grid reaches Google, never the precise device coordinates.
  return {
    latitude: Math.round(v.latitude * 10) / 10,
    longitude: Math.round(v.longitude * 10) / 10,
    city: typeof v.city === 'string' ? v.city.replace(/[<>\r\n]/g, ' ').trim().slice(0, 80) : '',
  };
}

const numberIn = (value: unknown, min: number, max: number): number | null =>
  typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max ? value : null;
const object = (value: unknown): Record<string, any> => value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, any> : {};

export function parseRegionalSource(kind: 'weather' | 'air' | 'pollen', value: unknown, now: number): Partial<RegionalContext> {
  const data = object(value);
  let observed = kind === 'weather' ? data.currentTime : data.dateTime;
  if (kind === 'pollen') {
    const day = data.dailyInfo?.[0];
    const date = day?.date;
    observed = date && Number.isInteger(date.year) && Number.isInteger(date.month) && Number.isInteger(date.day)
      ? `${date.year}-${String(date.month).padStart(2, '0')}-${String(date.day).padStart(2, '0')}T12:00:00Z` : undefined;
  }
  const timestamp = typeof observed === 'string' ? Date.parse(observed) : NaN;
  const tolerance = kind === 'pollen' ? 36 * 3600_000 : 3 * 3600_000;
  const futureTolerance = kind === 'pollen' ? 36 * 3600_000 : 10 * 60_000;
  if (!Number.isFinite(timestamp)) return { sources: [{ kind, status: 'unavailable', reason: 'missing_timestamp' }] };
  if (now - timestamp > tolerance || timestamp - now > futureTolerance) return { sources: [{ kind, status: 'stale', observed_at: observed }] };
  const sources: RegionalContext['sources'] = [{ kind, status: 'available', observed_at: observed }];
  if (kind === 'weather') {
    const celsius = (v: unknown) => object(v).unit === 'CELSIUS' ? numberIn(object(v).degrees, -90, 65) : null;
    const weather = {
      temperature_c: celsius(data.temperature), feels_like_c: celsius(data.feelsLikeTemperature),
      humidity_percent: numberIn(data.relativeHumidity, 0, 100), uv_index: numberIn(data.uvIndex, 0, 30),
    };
    if (Object.values(weather).every(v => v === null)) return { sources: [{ kind, status: 'unavailable', reason: 'missing_metrics' }] };
    return { weather, sources };
  }
  if (kind === 'air') {
    const index = Array.isArray(data.indexes) ? data.indexes.find((v: any) => v?.code === 'uaqi') : null;
    const aqi = numberIn(index?.aqi, 0, 100);
    return aqi === null ? { sources: [{ kind, status: 'unavailable', reason: 'missing_metrics' }] }
      : { air: { index: aqi, code: 'uaqi' }, sources };
  }
  const types = data.dailyInfo?.[0]?.pollenTypeInfo;
  const pollen = Array.isArray(types) ? types.flatMap((v: any) => {
    const index = numberIn(v?.indexInfo?.value, 0, 5);
    return index === null || !['GRASS', 'TREE', 'WEED'].includes(v?.code) ? [] : [{ type: v.code as string, index }];
  }).slice(0, 3) : [];
  return pollen.length ? { pollen, sources } : { sources: [{ kind, status: 'unavailable', reason: 'missing_metrics' }] };
}

export function regionalStatus(sources: RegionalContext['sources']): RegionalStatus {
  const count = sources.filter(s => s.status === 'available').length;
  return count === 3 ? 'available' : count > 0 ? 'partial' : 'unavailable';
}

export function regionalSeverity(aiSeverity: string, clinicalMinimum: string): string {
  const rank: Record<string, number> = { baixa: 0, moderada: 1, alta: 2, 'emergência': 3 };
  return (rank[aiSeverity] ?? 0) < (rank[clinicalMinimum] ?? 0) ? clinicalMinimum : aiSeverity;
}

interface ClinicalAdvice {
  severity: string;
  recommendation: string;
  suggested_specialty: string;
  summary?: string;
  when_to_seek_help?: string;
  self_care?: string[];
  red_flags?: string[];
}

export function applyRegionalClinicalFloor<T extends ClinicalAdvice>(ai: T, minimum: ClinicalAdvice): T {
  if (regionalSeverity(ai.severity, minimum.severity) === ai.severity) return ai;
  return {
    ...ai,
    severity: minimum.severity,
    recommendation: minimum.recommendation,
    suggested_specialty: minimum.suggested_specialty,
    summary: minimum.summary,
    when_to_seek_help: minimum.when_to_seek_help ?? minimum.recommendation,
    self_care: [],
    red_flags: [...new Set([...(minimum.red_flags ?? []), ...(ai.red_flags ?? [])])],
  };
}