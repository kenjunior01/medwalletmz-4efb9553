import { describe, expect, it } from 'vitest';
import { COUNTRY_CONFIGS, localTriage } from './triageFallback';

describe('local triage safety rules', () => {
  it('treats severe chest pain as an emergency', () => {
    const result = localTriage('dor no peito forte', null, null, COUNTRY_CONFIGS.MZ);
    expect(result.severity).toBe('emergência');
  });

  it('treats pregnancy with bleeding as an emergency', () => {
    const result = localTriage('grávida com sangramento', null, null, COUNTRY_CONFIGS.MZ);
    expect(result.severity).toBe('emergência');
  });

  it('escalates very intense pain for urgent assessment', () => {
    const result = localTriage('dor intensa', 30, null, COUNTRY_CONFIGS.MZ);
    expect(result.severity).toBe('alta');
  });
});