import { describe, expect, it } from 'vitest';
import { NVIDIA_TRIAGE_TIMEOUT_MS, TRIAGE_CLIENT_TIMEOUT_MS, triageAvailabilityNote } from '../../supabase/functions/_shared/triageAvailability';

describe('Disponibilidade da triagem', () => {
  it('aguarda a avaliação do servidor antes de desistir no cliente', () => {
    expect(NVIDIA_TRIAGE_TIMEOUT_MS).toBe(45_000);
    expect(TRIAGE_CLIENT_TIMEOUT_MS).toBeGreaterThan(NVIDIA_TRIAGE_TIMEOUT_MS);
  });
  it('distingue recusa de autorização de indisponibilidade temporária', () => {
    expect(triageAvailabilityNote(403, false)).not.toEqual(triageAvailabilityNote(504, false));
    expect(triageAvailabilityNote(401, false)).toEqual(triageAvailabilityNote(403, false));
  });
});