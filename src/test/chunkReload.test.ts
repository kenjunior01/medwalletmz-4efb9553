import { describe, expect, it } from "vitest";
import { isChunkLoadError, shouldReloadForChunkError } from "@/lib/chunkReload";

const memory = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
};

describe("chunk reload", () => {
  it("recognises a missing page file but not other errors", () => {
    expect(isChunkLoadError(new TypeError("Failed to fetch dynamically imported module: https://x/assets/Facilities-BtIqeEgA.js"))).toBe(true);
    expect(isChunkLoadError(new Error("Cannot read properties of undefined"))).toBe(false);
  });

  it("reloads once, then waits a minute before reloading again", () => {
    const s = memory();
    expect(shouldReloadForChunkError(s, 1_000)).toBe(true);
    expect(shouldReloadForChunkError(s, 30_000)).toBe(false);
    expect(shouldReloadForChunkError(s, 62_000)).toBe(true);
  });
});
