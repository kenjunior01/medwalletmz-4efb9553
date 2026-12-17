export const APP_AUTH_METHODS = ['google', 'email'] as const;

export function isAllowedSocialProvider(provider: string): provider is 'google' {
  return provider === 'google';
}

export function requiresEmailConfirmation(session: unknown): boolean {
  return session === null;
}

export function safeAuthNext(value: string | null): string | null {
  if (!value || !value.startsWith('/') || /[\\\r\n]/.test(value)) return null;
  try {
    const decoded = decodeURIComponent(value);
    if (decoded.startsWith('//') || /[\\\r\n]/.test(decoded)) return null;
    const url = new URL(value, 'https://medwallet.invalid');
    return url.origin === 'https://medwallet.invalid' ? value : null;
  } catch { return null; }
}

export function authErrorMessage(error: { message?: string; code?: string }, fallback: string): string {
  const code = error.code || '';
  const message = (error.message || '').toLowerCase();
  if (code === 'email_not_confirmed' || message.includes('email not confirmed')) return 'Confirme o seu email antes de entrar. Verifique também a pasta de spam.';
  if (code === 'invalid_credentials' || message.includes('invalid login credentials')) return 'Email ou palavra-passe incorretos. Se criou a conta com Google, utilize Continuar com Google ou recupere a palavra-passe.';
  if (code === 'over_email_send_rate_limit' || code === 'over_request_rate_limit' || message.includes('rate limit')) return 'Foram feitos demasiados pedidos. Aguarde alguns minutos antes de tentar novamente.';
  if (code === 'user_already_exists' || message.includes('already registered')) return 'Este email já tem uma conta. Entre ou recupere a palavra-passe.';
  if (code === 'weak_password' || message.includes('password')) return 'Escolha uma palavra-passe mais forte, com pelo menos 8 caracteres, letras e números.';
  if (message.includes('fetch') || message.includes('network')) return 'Não foi possível ligar ao serviço. Verifique a internet e tente novamente.';
  return fallback;
}