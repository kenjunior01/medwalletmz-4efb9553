import { describe, expect, it } from 'vitest';
import { CURRENCIES, formatCurrency, getCurrencySymbol } from './currency';

describe('GBP currency support', () => {
  it('uses British English formatting and the pound symbol', () => {
    expect(CURRENCIES.GBP.locale).toBe('en-GB');
    expect(getCurrencySymbol('GBP')).toBe('£');
    expect(formatCurrency(1234.5, 'GBP')).toBe('£1,234.50');
  });
});
