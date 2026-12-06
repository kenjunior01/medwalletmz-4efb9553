export function sosOwner(verifiedUserId: string | null, requestedUserId?: unknown): string | null {
  if (requestedUserId && requestedUserId !== verifiedUserId) throw new Error('forbidden');
  return verifiedUserId;
}