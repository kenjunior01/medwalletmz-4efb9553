import { describe, expect, it } from 'vitest';
import { parseRegionalSource, regionalLocation, regionalStatus, regionalSeverity, applyRegionalClinicalFloor } from '../../supabase/functions/_shared/regionalContextPolicy';

const now = Date.parse('2026-12-09T12:00:00Z');
describe('Contexto regional seguro', () => {
  it('remove instruções de espera quando a prioridade clínica exige urgência', () => {
    const ai = { severity: 'baixa', recommendation: 'Observe em casa', suggested_specialty: 'Geral', summary: 'Pode aguardar', when_to_seek_help: 'Daqui a uma semana', self_care: ['Repousar'] };
    const minimum = { severity: 'alta', recommendation: 'Avaliação presencial nas próximas horas', suggested_specialty: 'Urgência' };
    const result = applyRegionalClinicalFloor(ai, minimum);
    expect(result.severity).toBe('alta');
    expect(result.summary).toBeUndefined();
    expect(result.when_to_seek_help).toBe(minimum.recommendation);
    expect(result.self_care).toEqual([]);
  });
  it('não permite que contexto ambiental reduza a prioridade clínica', () => {
    expect(regionalSeverity('baixa', 'alta')).toBe('alta');
    expect(regionalSeverity('moderada', 'emergência')).toBe('emergência');
    expect(regionalSeverity('alta', 'moderada')).toBe('alta');
  });
  it('envia apenas uma localização aproximada', () => {
    expect(regionalLocation({ latitude: -25.9692, longitude: 32.5732, city: 'Maputo' })).toEqual({ latitude: -26, longitude: 32.6, city: 'Maputo' });
  });
  it('recusa coordenadas inválidas ou ausentes', () => {
    for (const value of [null, {}, { latitude: 91, longitude: 0 }, { latitude: 0, longitude: Infinity }, { latitude: '0', longitude: 0 }]) expect(regionalLocation(value)).toBeNull();
  });
  it('não inventa temperatura, ar ou pólen quando faltam dados', () => {
    for (const kind of ['weather', 'air', 'pollen'] as const) {
      const result = parseRegionalSource(kind, {}, now);
      expect(result.sources?.[0].status).toBe('unavailable');
      expect(result[kind]).toBeUndefined();
    }
  });
  it('ignora observações meteorológicas antigas', () => {
    const result = parseRegionalSource('weather', { currentTime: '2026-12-08T12:00:00Z', temperature: { degrees: 30, unit: 'CELSIUS' } }, now);
    expect(result.sources?.[0].status).toBe('stale');
    expect(result.weather).toBeUndefined();
  });
  it('distingue temperatura ambiente de outros valores e preserva zero real', () => {
    const result = parseRegionalSource('weather', { currentTime: new Date(now).toISOString(), temperature: { degrees: 0, unit: 'CELSIUS' }, relativeHumidity: 50 }, now);
    expect(result.weather?.temperature_c).toBe(0);
    expect(result.weather?.uv_index).toBeNull();
  });
  it('não converte Fahrenheit em temperatura clínica ou Celsius', () => {
    expect(parseRegionalSource('weather', { currentTime: new Date(now).toISOString(), temperature: { degrees: 80, unit: 'FAHRENHEIT' } }, now).weather).toBeUndefined();
  });
  it('preserva o índice universal de qualidade do ar sem inverter a escala', () => {
    expect(parseRegionalSource('air', { dateTime: new Date(now).toISOString(), indexes: [{ code: 'uaqi', aqi: 100 }] }, now).air).toEqual({ code: 'uaqi', index: 100 });
  });
  it('usa apenas índices de pólen publicados com data', () => {
    expect(parseRegionalSource('pollen', { dailyInfo: [{ date: { year: 2026, month: 12, day: 9 }, pollenTypeInfo: [{ code: 'TREE', indexInfo: { value: 0 } }] }] }, now).pollen).toEqual([{ type: 'TREE', index: 0 }]);
  });
  it('assinala cobertura parcial em vez de assumir disponibilidade total', () => {
    expect(regionalStatus([{ kind: 'weather', status: 'available' }, { kind: 'air', status: 'unavailable' }, { kind: 'pollen', status: 'stale' }])).toBe('partial');
  });
});