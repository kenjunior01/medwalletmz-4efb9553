import { describe, expect, it } from 'vitest';
import { APP_AUTH_METHODS, isAllowedSocialProvider, requiresEmailConfirmation } from './authPolicy';

describe('Métodos de entrada permitidos', () => {
  it('permite apenas Google e email', () => {
    expect(APP_AUTH_METHODS).toEqual(['google', 'email']);
    expect(isAllowedSocialProvider('google')).toBe(true);
    for (const provider of ['apple', 'microsoft', 'lovable']) {
      expect(isAllowedSocialProvider(provider)).toBe(false);
    }
  });
  it('não trata uma conta sem sessão como entrada concluída', () => {
    expect(requiresEmailConfirmation(null)).toBe(true);
    expect(requiresEmailConfirmation({ user: { id: 'test' } })).toBe(false);
  });
});