import { describe, expect, it } from 'vitest';
import { allowedAudioSource } from '../../supabase/functions/_shared/audioSourcePolicy';

describe('audio source destinations', () => {
  const origin = 'https://backend.example.com';
  it('rejects arbitrary hosts, local networks and unrelated backend paths', () => {
    for (const input of ['http://127.0.0.1/private', 'http://169.254.169.254/latest', 'https://evil.example/audio', origin+'/rest/v1/profiles']) {
      expect(allowedAudioSource(input, origin)).toBeNull();
    }
  });
  it('allows signed audio only on the project storage origin', () => {
    expect(allowedAudioSource(origin+'/storage/v1/object/sign/voice/user/audio.wav?token=test', origin)?.origin).toBe(origin);
  });
});