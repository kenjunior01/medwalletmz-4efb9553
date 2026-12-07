interface PayPalBillingCycle {
  frequency?: { interval_unit?: string; interval_count?: number };
  tenure_type?: string;
  total_cycles?: number;
  pricing_scheme?: {
    fixed_price?: { currency_code?: string; value?: string };
    setup_fee?: { currency_code?: string; value?: string };
  };
}

interface PayPalBillingPlan {
  status?: string;
  billing_cycles?: PayPalBillingCycle[];
}

function isPrice(cycle: PayPalBillingCycle, amount: string) {
  const fixedPrice = cycle.pricing_scheme?.fixed_price;
  return !cycle.pricing_scheme?.setup_fee
    && fixedPrice?.currency_code === 'GBP'
    && fixedPrice.value === amount;
}

export function paypalBillingPlanMatches(
  plan: PayPalBillingPlan | null,
  monthlyPrice: number,
  trial: boolean,
): boolean {
  if (plan?.status !== 'ACTIVE' || !Array.isArray(plan.billing_cycles)) return false;

  const regularCycles = plan.billing_cycles.filter((cycle) => cycle.tenure_type === 'REGULAR');
  const trialCycles = plan.billing_cycles.filter((cycle) => cycle.tenure_type === 'TRIAL');
  const regular = regularCycles[0];
  if (
    regularCycles.length !== 1
    || regular?.frequency?.interval_unit !== 'MONTH'
    || regular.frequency.interval_count !== 1
    || regular.total_cycles !== 0
    || !isPrice(regular, monthlyPrice.toFixed(2))
  ) {
    return false;
  }

  if (!trial) return trialCycles.length === 0 && plan.billing_cycles.length === 1;
  const trialCycle = trialCycles[0];
  return trialCycles.length === 1
    && plan.billing_cycles.length === 2
    && trialCycle?.frequency?.interval_unit === 'DAY'
    && trialCycle.frequency.interval_count === 14
    && trialCycle.total_cycles === 1
    && isPrice(trialCycle, '0.00');
}
