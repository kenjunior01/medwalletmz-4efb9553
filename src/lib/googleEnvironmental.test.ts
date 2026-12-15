import { beforeEach, describe, expect, it, vi } from "vitest";
import { fetchEnvironmentalHealth } from "./googleEnvironmental";

const { invoke } = vi.hoisted(() => ({ invoke: vi.fn() }));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { functions: { invoke } },
}));

describe("fetchEnvironmentalHealth", () => {
  beforeEach(() => {
    invoke.mockReset();
  });

  it("rounds coordinates and preserves unavailable values from the server", async () => {
    const result = {
      aqi: null,
      category: "Indisponível",
      temp: 18.5,
      condition: "Parcialmente nublado",
      recommendation: "Leituras ambientais recebidas.",
      alerts: [],
      source: "Open-Meteo",
      retrievedAt: "2026-12-15T10:00:00.000Z",
      sourceTimestamps: { airQuality: null, weather: "2026-12-15T10:00" },
      status: "partial",
    };
    invoke.mockResolvedValue({ data: result, error: null });

    await expect(fetchEnvironmentalHealth(-25.96923, 32.57326)).resolves.toEqual(result);
    expect(invoke).toHaveBeenCalledWith("regional-environment", {
      body: { latitude: -25.97, longitude: 32.57 },
    });
  });

  it("rejects invalid coordinates before contacting the function", async () => {
    await expect(fetchEnvironmentalHealth(91, 32)).rejects.toThrow("Coordenadas inválidas.");
    expect(invoke).not.toHaveBeenCalled();
  });

  it("surfaces unavailable server data instead of creating safe defaults", async () => {
    invoke.mockResolvedValue({ data: null, error: new Error("unavailable") });

    await expect(fetchEnvironmentalHealth(-25.97, 32.57)).rejects.toThrow(
      "Não foi possível obter dados ambientais verificados.",
    );
  });
});
