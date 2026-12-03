/**
 * Testes unitários para src/lib/openrouter.ts
 * Verifica a lógica de fallback, parsing e validação
 * sem chamar a rede (mock de fetch).
 */
import { describe, it, expect, vi, beforeEach } from "vitest";

const { nvidiaChat } = vi.hoisted(() => ({ nvidiaChat: vi.fn() }));
vi.mock('@/lib/nemotron', () => ({
  nemotronChat: nvidiaChat,
  isNemotronAvailable: () => true,
}));

const {
  openRouterChat,
  openRouterStructured,
  isOpenRouterConfigured,
  simulateOpenRouterResponse,
} = await import("./openrouter");

describe("isOpenRouterConfigured", () => {
  it("usa a disponibilidade do serviço NVIDIA partilhado", () => {
    expect(isOpenRouterConfigured()).toBe(true);
  });
});

describe("simulateOpenRouterResponse", () => {
  it("uses a conservative message when AI is unavailable", () => {
    expect(simulateOpenRouterResponse('malária').toLowerCase()).toContain('temporariamente indisponível');
  });
});

describe("openRouterChat compatibility wrapper", () => {
  beforeEach(() => {
    nvidiaChat.mockReset();
    nvidiaChat.mockResolvedValue({ text: 'Resposta NVIDIA' });
  });

  it("uses the shared NVIDIA server call", async () => {
    await expect(openRouterChat('ola')).resolves.toBe('Resposta NVIDIA');
    expect(nvidiaChat).toHaveBeenCalledWith(expect.objectContaining({ mode: 'raw', userMessage: 'ola' }));
  });
});

describe("openRouterStructured — fallback graceful", () => {
  beforeEach(() => {
    nvidiaChat.mockReset();
  });

  it("retorna fallback quando a API falha", async () => {
    nvidiaChat.mockRejectedValue(new Error('provider unavailable'));
    const result = await openRouterStructured<{ risk: "low" | "high" }>(
      "Avalia risco",
      { fallback: { risk: "low" } },
    );
    expect(result).toEqual({ risk: "low" });
  });

  it("faz parse do JSON quando a API responde corretamente", async () => {
    nvidiaChat.mockResolvedValue({ text: '{"risk":"high"}' });

    const result = await openRouterStructured<{ risk: "low" | "high" }>(
      "Avalia risco",
      { fallback: { risk: "low" } },
    );
    expect(result).toEqual({ risk: "high" });
  });
});
