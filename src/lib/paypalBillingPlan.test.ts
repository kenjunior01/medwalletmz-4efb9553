import { describe, expect, it } from 'vitest';
import { paypalBillingPlanMatches } from '../../supabase/functions/_shared/paypalPlanPolicy';

const regularCycle = {
  frequency: { interval_unit: 'MONTH', interval_count: 1 },
  tenure_type: 'REGULAR',
  total_cycles: 0,
  pricing_scheme: { fixed_price: { currency_code: 'GBP', value: '7.99' } },
};

const trialCycle = {
  frequency: { interval_unit: 'DAY', interval_count: 14 },
  tenure_type: 'TRIAL',
  total_cycles: 1,
  pricing_scheme: { fixed_price: { currency_code: 'GBP', value: '0.00' } },
};

describe('UK PayPal billing plan validation', () => {
  it('accepts a 14-day GBP trial followed by the configured monthly price', () => {
    expect(paypalBillingPlanMatches({
      status: 'ACTIVE',
      billing_cycles: [trialCycle, regularCycle],
    }, 7.99, true)).toBe(true);
  });

  it('accepts a monthly-only GBP plan for subscribers without a trial', () => {
    expect(paypalBillingPlanMatches({
      status: 'ACTIVE',
      billing_cycles: [regularCycle],
    }, 7.99, false)).toBe(true);
  });

  it('rejects a mismatched price, currency, or trial length', () => {
    expect(paypalBillingPlanMatches({
      status: 'ACTIVE',
      billing_cycles: [trialCycle, { ...regularCycle, pricing_scheme: { fixed_price: { currency_code: 'GBP', value: '8.99' } } }],
    }, 7.99, true)).toBe(false);
    expect(paypalBillingPlanMatches({
      status: 'ACTIVE',
      billing_cycles: [{ ...regularCycle, pricing_scheme: { fixed_price: { currency_code: 'USD', value: '7.99' } } }],
    }, 7.99, false)).toBe(false);
    expect(paypalBillingPlanMatches({
      status: 'ACTIVE',
      billing_cycles: [{ ...trialCycle, frequency: { interval_unit: 'DAY', interval_count: 30 } }, regularCycle],
    }, 7.99, true)).toBe(false);
  });
});
