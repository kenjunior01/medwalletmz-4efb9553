type ChoiceStorage = Pick<Storage, 'getItem' | 'setItem'>;

/** País escolhido pelo utilizador, incluindo escolhas guardadas pela versão anterior da aplicação. */
export function savedCountryChoice(storage: ChoiceStorage): string | null {
  try {
    const current = storage.getItem('userSelectedCountryId');
    if (current) return current;
    const legacy = storage.getItem('selectedCountryId');
    if (legacy) {
      storage.setItem('userSelectedCountryId', legacy);
      return legacy;
    }
  } catch {
    // Armazenamento indisponível: sem escolha guardada.
  }
  return null;
}
