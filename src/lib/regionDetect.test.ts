import { beforeEach, describe, expect, it, vi } from 'vitest';
import { detectCountryByIp } from './regionDetect';

describe('region detection', () => {
  beforeEach(() => {
    sessionStorage.clear();
    vi.restoreAllMocks();
  });

  it('returns a detected country as a suggestion only', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: vi.fn().mockResolvedValue({ country: 'BR' }),
    }));

    await expect(detectCountryByIp()).resolves.toBe('BR');
  });

  it('returns null for an unavailable third-party service', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false }));
    await expect(detectCountryByIp()).resolves.toBeNull();
  });

  it('returns null instead of exposing network failures', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('network details')));
    await expect(detectCountryByIp()).resolves.toBeNull();
  });
});
