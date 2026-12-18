export const NVIDIA_TRIAGE_TIMEOUT_MS = 45_000;
export const TRIAGE_CLIENT_TIMEOUT_MS = 55_000;

export function triageAvailabilityNote(status: number | undefined, english: boolean): string {
  if (status === 401 || status === 403) {
    return english
      ? 'NVIDIA refused authorization. Only basic safety guidance is available; the platform administrator must check the NVIDIA connection.'
      : 'A NVIDIA recusou a autorização. Esta é apenas uma orientação básica de segurança; o responsável pela plataforma precisa verificar a ligação NVIDIA.';
  }
  return english
    ? 'Advanced assessment is temporarily unavailable. This basic safety guidance is not a diagnosis and should be confirmed with a healthcare professional.'
    : 'A avaliação NVIDIA não ficou disponível. Esta orientação básica não é um diagnóstico e deve ser confirmada por um profissional.';
}

/** Shown when the metered assessment is withheld because the caller has no verified session. */
export function triageSignInNote(english: boolean): string {
  return english
    ? 'Sign in to receive the advanced AI assessment. This basic safety guidance is not a diagnosis and should be confirmed with a healthcare professional.'
    : 'Entre na sua conta para receber a avaliação avançada por IA. Esta orientação básica não é um diagnóstico e deve ser confirmada por um profissional.';
}

/** The metered model is reached only for a verified session; decoded or missing tokens never qualify. */
export function mayUseMeteredTriage(identity: unknown): boolean {
  return Boolean(identity && typeof identity === 'object' && 'user' in identity && (identity as { user?: { id?: unknown } }).user?.id);
}
