// This one-time repair must never accept arbitrary account identifiers.
export const compromisedAccounts = [
  'gestor.nacional@medwalletmz.online',
  'utente.ana@medwalletmz.online',
  'utente.carlos@medwalletmz.online',
  'utente.fatima@medwalletmz.online',
  'utente.joao@medwalletmz.online',
  'utente.rosa@medwalletmz.online',
] as const;

export const compromisedAccountIds: Record<(typeof compromisedAccounts)[number], string> = {
  'gestor.nacional@medwalletmz.online': '4ebfdae5-54ec-4735-a79c-64e04ad5c9e8',
  'utente.ana@medwalletmz.online': '68479f6f-b109-4e2d-8133-e4a33451d9ef',
  'utente.carlos@medwalletmz.online': 'baaed42a-a2c5-44cd-b633-433378afee07',
  'utente.fatima@medwalletmz.online': '70a6dba6-106d-4d61-8e5b-237c691e2f7b',
  'utente.joao@medwalletmz.online': 'f47bd3f8-db82-4cc9-8f24-7a81c7bca0c1',
  'utente.rosa@medwalletmz.online': '6e9711e9-bad8-4745-af0a-51924c3dc73c',
};

export function createDiscardedPassword(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return `Aa1!${Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('')}`;
}