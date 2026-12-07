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

  it('uses UK emergency and non-emergency contacts with British English', () => {
    expect(COUNTRY_CONFIGS.GB.emergency_phone).toBe('999 or 112');
    expect(COUNTRY_CONFIGS.GB.non_emergency_phone).toContain('111');
    expect(COUNTRY_CONFIGS.GB.dialect).toBe('British English');
  });

  it.each([
    'I have severe chest pain and difficulty breathing',
    'I have sudden weakness on one side and slurred speech',
    'I am pregnant and have heavy bleeding',
    'I have suicidal thoughts',
    'I am unconscious',
    'I have heavy bleeding that will not stop',
  ])('recognises UK emergency symptoms: %s', (symptoms) => {
    const result = localTriage(symptoms, null, null, COUNTRY_CONFIGS.GB);
    expect(result.severity).toBe('emergência');
    expect(result.recommendation).toContain('999 or 112');
  });

  it('routes high fever and persistent vomiting to urgent UK advice', () => {
    const result = localTriage('I have a high fever and persistent vomiting', 30, null, COUNTRY_CONFIGS.GB);
    expect(result.severity).toBe('alta');
    expect(result.recommendation).toContain('NHS 111');
  });

  it('classifies mild nasal congestion as lower priority', () => {
    const result = localTriage('I have mild nasal congestion for one day', 30, 'one day', COUNTRY_CONFIGS.GB);
    expect(result.severity).toBe('baixa');
  });

  it('escalates a headache lasting three weeks for professional assessment', () => {
    const result = localTriage('I have a headache', 30, 'three weeks', COUNTRY_CONFIGS.GB);
    expect(result.severity).toBe('alta');
    expect(result.recommendation).toContain('NHS 111');
  });

  it('does not make a specific claim when symptom information is empty', () => {
    const result = localTriage('', null, null, COUNTRY_CONFIGS.GB);
    expect(result.severity).toBe('moderada');
    expect(result.recommendation).toContain('cannot safely assess');
  });

  it('does not treat a clearly denied chest pain as an emergency by itself', () => {
    const result = localTriage('I have no chest pain', 30, null, COUNTRY_CONFIGS.GB);
    expect(result.severity).not.toBe('emergência');
  });
});