/** Painel a que cada papel de gestão tem realmente acesso. */
export function managerPanelFor(hasRole: (role: any) => boolean): string | null {
  if (hasRole('admin')) return '/admin';
  if (hasRole('country_manager')) return '/manager';
  if (hasRole('regional_ceo')) return '/regional-ceo';
  if (hasRole('provincial_manager') || hasRole('regional_manager')) return '/regional';
  return null;
}
