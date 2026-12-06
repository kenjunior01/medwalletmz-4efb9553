export function safeLanguageTag(value: unknown): string | null {
  return typeof value === 'string' && /^(auto|[a-z]{2,3}(?:[-_][A-Za-z]{2,4})?)$/.test(value)
    ? value.replace('_', '-') : null;
}

export function safeClientMessages(value: unknown): Array<{ role: 'user' | 'assistant'; content: string }> {
  if (!Array.isArray(value)) return [];
  return value.slice(-16).flatMap((item) => {
    if (!item || typeof item !== 'object' || typeof item.content !== 'string') return [];
    if (item.role !== 'user' && item.role !== 'assistant') return [];
    return [{ role: item.role as 'user' | 'assistant', content: item.content.slice(0, 8000) }];
  });
}