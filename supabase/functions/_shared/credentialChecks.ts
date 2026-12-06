/** Compare against a server-held credential, never against decoded claims. */
export function matchesInternalCredential(header: string | null, secret: string | undefined): boolean {
  if (!secret || !header?.startsWith('Bearer ')) return false;
  return header.slice(7).trim() === secret;
}