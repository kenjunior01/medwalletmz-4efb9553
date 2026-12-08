export const APP_AUTH_METHODS = ['google', 'email'] as const;

export function isAllowedSocialProvider(provider: string): provider is 'google' {
  return provider === 'google';
}

export function requiresEmailConfirmation(session: unknown): boolean {
  return session === null;
}