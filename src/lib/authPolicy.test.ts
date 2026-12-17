import { describe, expect, it } from 'vitest';
import { APP_AUTH_METHODS, isAllowedSocialProvider, requiresEmailConfirmation, safeAuthNext, authErrorMessage } from './authPolicy';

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

describe('Retorno e erros de autenticação', () => {
  it('preserva o destino interno do registo', () => {
    expect(safeAuthNext('/register?role=doctor')).toBe('/register?role=doctor');
  });
  it('rejeita destinos externos e variantes codificadas', () => {
    for (const value of ['https://evil.test', '//evil.test', '/\\evil.test', '/%2fevil.test', '/%5cevil.test', '/%0aevil.test']) expect(safeAuthNext(value)).toBeNull();
  });
  it('explica a confirmação pendente em vez de um erro genérico', () => {
    expect(authErrorMessage({code:'email_not_confirmed'}, 'Erro')).toContain('Confirme o seu email');
  });
  it('distingue as credenciais inválidas e a limitação de envio', () => {
    expect(authErrorMessage({code:'invalid_credentials'}, 'Erro')).toContain('Continuar com Google');
    expect(authErrorMessage({code:'over_email_send_rate_limit'}, 'Erro')).toContain('Aguarde');
  });
});
