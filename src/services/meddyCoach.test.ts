import { beforeEach, describe, expect, it, vi } from 'vitest';

const { nvidiaChat, availability } = vi.hoisted(() => ({
  nvidiaChat: vi.fn(),
  availability: { enabled: true },
}));

vi.mock('@/lib/nemotron', () => ({
  nemotronChat: nvidiaChat,
  isNemotronAvailable: () => availability.enabled,
}));

vi.mock('@/integrations/supabase/client', () => ({ supabase: { from: vi.fn() } }));

const { detectCrisis } = await import('./meddyCoach');

describe('Meddy crisis detection through NVIDIA', () => {
  beforeEach(() => {
    nvidiaChat.mockReset();
    availability.enabled = true;
  });

  it('flags explicit self-harm language immediately without a model call', async () => {
    const result = await detectCrisis('I want to kill myself');

    expect(result.is_crisis).toBe(true);
    expect(result.severity).toBe('severe');
    expect(nvidiaChat).not.toHaveBeenCalled();
  });

  it('uses NVIDIA for nuanced messages and validates its structured response', async () => {
    nvidiaChat.mockResolvedValueOnce({
      text: '{"is_crisis":true,"severity":"moderate","categories":["depression"],"suggested_response":"Offer support"}',
    });

    const result = await detectCrisis('Sinto-me sem esperança e isolado.');

    expect(nvidiaChat).toHaveBeenCalledWith(expect.objectContaining({ mode: 'raw', max_tokens: 200 }));
    expect(result).toEqual({
      is_crisis: true,
      severity: 'moderate',
      categories: ['depression'],
      suggested_response: 'Offer support',
    });
  });

  it('uses a safe non-crisis fallback if NVIDIA is unavailable', async () => {
    availability.enabled = false;

    const result = await detectCrisis('Hoje estou cansado.');

    expect(result).toEqual({ is_crisis: false, severity: 'none', categories: [], suggested_response: '' });
    expect(nvidiaChat).not.toHaveBeenCalled();
  });
});