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
export function authCallbackMessage(params: URLSearchParams): string {
  const code = params.get('error_code') || params.get('error') || '';
  const messages: Record<string,string> = {
    otp_expired: 'O link de email expirou ou já foi utilizado. Peça um novo link.',
    access_denied: 'A Google não autorizou esta entrada. Volte a escolher a conta e confirme a autorização.',
    server_error: 'Não foi possível concluir a autorização Google. Tente novamente; se persistir, indique o código apresentado abaixo.',
    invalid_request: 'O pedido de entrada é inválido. Inicie uma nova entrada com Google.',
    redirect_uri_mismatch: 'O endereço de retorno Google não corresponde à configuração da aplicação.',
    unauthorized_client: 'A configuração Google não autorizou esta aplicação.',
    bad_oauth_state: 'A tentativa Google perdeu a ligação ao navegador. Inicie uma nova entrada neste navegador.',
  };
  return messages[code] || 'Não foi possível concluir a autorização. Inicie uma nova entrada com Google.';
}

/** Só uma entrada de outra conta substitui a página pelo ecrã de carregamento; renovações da mesma sessão não. */
export function authEventBlocksPage(event: string, loadedUserId: string | null, nextUserId: string | null): boolean {
  return event === 'SIGNED_IN' && nextUserId !== loadedUserId;
}
