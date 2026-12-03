import { beforeEach, describe, expect, it, vi } from 'vitest';

const { nvidiaChat } = vi.hoisted(() => ({ nvidiaChat: vi.fn() }));
vi.mock('@/lib/nemotron', () => ({
  nemotronChat: nvidiaChat,
  isNemotronAvailable: () => true,
}));

const {
  geminiChat,
  geminiStructured,
  isGeminiConfigured,
  simulateGeminiResponse,
  GEMINI_SYSTEM_PROMPTS,
} = await import('./gemini');

describe('NVIDIA-backed compatibility helpers', () => {
  beforeEach(() => {
    nvidiaChat.mockReset();
    nvidiaChat.mockResolvedValue({ text: 'Resposta NVIDIA' });
  });

  it('uses the server-side NVIDIA model without a browser provider key', () => {
    expect(isGeminiConfigured()).toBe(true);
  });

  it('keeps the existing health-topic prompt set', () => {
    expect(Object.keys(GEMINI_SYSTEM_PROMPTS).sort()).toEqual(['ape', 'art', 'malaria', 'maternal', 'tb']);
  });

  it('forwards prompts and history to the shared NVIDIA client', async () => {
    const reply = await geminiChat('ola', {
      systemPrompt: 'Responde com cuidado',
      history: [{ role: 'model', text: 'Olá' }],
    });
    expect(reply).toBe('Resposta NVIDIA');
    expect(nvidiaChat).toHaveBeenCalledWith(expect.objectContaining({
      mode: 'raw',
      systemPrompt: 'Responde com cuidado',
      userMessage: 'ola',
      history: [{ role: 'assistant', content: 'Olá' }],
    }));
  });

  it('parses structured JSON and returns its safe fallback on failure', async () => {
    nvidiaChat.mockResolvedValueOnce({ text: '{"risk":"high"}' });
    const result = await geminiStructured<{ risk: 'low' | 'high' }>('Avalia risco', { fallback: { risk: 'low' } });
    expect(result).toEqual({ risk: 'high' });

    nvidiaChat.mockRejectedValueOnce(new Error('provider unavailable'));
    const fallback = await geminiStructured<{ risk: 'low' | 'high' }>('Avalia risco', { fallback: { risk: 'low' } });
    expect(fallback).toEqual({ risk: 'low' });
  });

  it('does not invent treatment when the provider is unavailable', () => {
    const response = simulateGeminiResponse('malária');
    expect(response.toLowerCase()).toContain('temporariamente indisponível');
    expect(response.toLowerCase()).not.toContain('dose');
  });
});