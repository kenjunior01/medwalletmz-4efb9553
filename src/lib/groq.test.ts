/**
 * Testes unitários para src/lib/groq.ts
 * Verifica a lógica de fallback, parsing e validação
 * sem chamar a rede (mock de fetch).
 */
import { describe, it, expect, vi, beforeEach } from "vitest";

const { nvidiaChat } = vi.hoisted(() => ({ nvidiaChat: vi.fn() }));
vi.mock('@/lib/nemotron', () => ({
  nemotronChat: nvidiaChat,
  isNemotronAvailable: () => true,
}));

const { groqChat, groqStructured, isGroqConfigured, simulateGroqResponse } =
  await import("./groq");

describe("isGroqConfigured", () => {
  it("usa o serviço NVIDIA partilhado", () => {
    expect(isGroqConfigured()).toBe(true);
  });
});

describe("simulateGroqResponse", () => {
  it("uses a conservative message if the model is unavailable", () => {
    expect(simulateGroqResponse('malária').toLowerCase()).toContain('temporariamente indisponível');
  });
});

describe("groqChat compatibility wrapper", () => {
  beforeEach(() => {
    nvidiaChat.mockReset();
    nvidiaChat.mockResolvedValue({ text: 'Resposta NVIDIA' });
  });

  it("uses the shared NVIDIA server call, not a provider key in the browser", async () => {
    await expect(groqChat('ola')).resolves.toBe('Resposta NVIDIA');
    expect(nvidiaChat).toHaveBeenCalledWith(expect.objectContaining({ mode: 'raw', userMessage: 'ola' }));
  });
});

describe("groqStructured — fallback graceful", () => {
  beforeEach(() => {
    nvidiaChat.mockReset();
  });

  it("retorna fallback quando a API falha", async () => {
    nvidiaChat.mockRejectedValue(new Error('provider unavailable'));
    const result = await groqStructured<{ risk: "low" | "high" }>(
      "Avalia risco",
      { fallback: { risk: "low" } },
    );
    expect(result).toEqual({ risk: "low" });
  });

  it("faz parse do JSON quando a API responde corretamente", async () => {
    nvidiaChat.mockResolvedValue({ text: '{"risk":"high"}' });

    const result = await groqStructured<{ risk: "low" | "high" }>(
      "Avalia risco",
      { fallback: { risk: "low" } },
    );
    expect(result).toEqual({ risk: "high" });
  });
});
