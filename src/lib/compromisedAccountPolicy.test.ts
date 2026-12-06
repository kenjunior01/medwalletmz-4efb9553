import { describe, expect, it } from 'vitest';
import { compromisedAccounts, createDiscardedPassword } from '../../supabase/functions/_shared/compromisedAccountPolicy';

describe('authorised credential repair', () => {
  it('targets only the national manager and the five named demo patients', () => {
    expect([...compromisedAccounts]).toEqual([
      'gestor.nacional@medwalletmz.online',
      'utente.ana@medwalletmz.online',
      'utente.carlos@medwalletmz.online',
      'utente.fatima@medwalletmz.online',
      'utente.joao@medwalletmz.online',
      'utente.rosa@medwalletmz.online',
    ]);
  });
  it('generates independent high-entropy replacements rather than shared credentials', () => {
    const passwords = Array.from({ length: 6 }, createDiscardedPassword);
    expect(new Set(passwords).size).toBe(6);
    for (const password of passwords) expect(password).toMatch(/^Aa1![a-f0-9]{64}$/);
  });
});