import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Loader2 } from '@/components/icons/lucide-compat';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { formatCurrency } from '@/lib/currency';

interface UkPlan {
  slug: string;
  name: string;
  description: string;
  price_gbp: number;
  trial_days: number;
  features: string[];
  badge: string | null;
}

const errorMessages: Record<string, string> = {
  subscription_already_open: 'You already have a pending or active subscription. Manage it from your subscriptions page.',
  plan_not_available: 'This plan is not available at the moment. Please try again later.',
  paypal_not_configured: 'PayPal checkout is not ready yet. Please check back soon.',
  paypal_plan_not_configured: 'PayPal plans are not configured yet. Please check back soon.',
  paypal_plan_misconfigured: 'This PayPal plan does not match the advertised monthly price. Please contact support.',
};

export default function UkPlans() {
  const { user } = useAuth();
  const [plans, setPlans] = useState<UkPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [checkoutAvailable, setCheckoutAvailable] = useState(false);
  const [startingSlug, setStartingSlug] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const [plansResult, availabilityResult] = await Promise.all([
          (supabase as any)
            .from('uk_subscription_plans')
            .select('slug, name, description, price_gbp, trial_days, features, badge')
            .eq('is_active', true)
            .order('sort_order'),
          supabase.functions.invoke('uk-paypal-subscriptions', { body: { action: 'availability' } }),
        ]);

        if (!active) return;
        if (plansResult.error) {
          setMessage('We could not load UK subscription plans. Please try again later.');
        } else {
          setPlans(((plansResult.data ?? []) as UkPlan[]).map((plan) => ({
            ...plan,
            features: Array.isArray(plan.features)
              ? plan.features.filter((feature): feature is string => typeof feature === 'string')
              : [],
          })));
        }
        setCheckoutAvailable(availabilityResult.data?.available === true && !availabilityResult.error);
      } catch {
        if (active) setMessage('We could not load UK subscription plans. Please try again later.');
      }
      if (active) setLoading(false);
    };
    void load();
    return () => { active = false; };
  }, []);

  const startSubscription = async (plan: UkPlan) => {
    setMessage(null);
    if (!user) {
      setMessage('Please sign in or create an account before starting a subscription.');
      return;
    }
    if (!checkoutAvailable) {
      setMessage('PayPal checkout is not ready yet. Please check back soon.');
      return;
    }

    setStartingSlug(plan.slug);
    try {
      const { data, error } = await supabase.functions.invoke('uk-paypal-subscriptions', {
        body: { action: 'create', plan_slug: plan.slug },
      });
      if (error || typeof data?.approval_url !== 'string') {
        const code = typeof data?.error === 'string' ? data.error : '';
        setMessage(errorMessages[code] ?? 'We could not start your PayPal subscription. Please try again.');
        return;
      }
      window.location.assign(data.approval_url);
    } catch {
      setMessage('We could not reach PayPal to start your subscription. Please try again.');
    } finally {
      setStartingSlug(null);
    }
  };

  return (
    <main lang="en-GB" className="min-h-screen bg-slate-950 px-5 py-10 text-white">
      <div className="mx-auto max-w-6xl">
        <header className="flex items-center justify-between gap-4">
          <Link to="/uk" className="text-xl font-bold">MedWallet</Link>
          <Link to={user ? '/uk/subscriptions' : '/auth'} className="text-sm text-teal-300 hover:text-teal-200">
            {user ? 'Manage subscriptions' : 'Sign in'}
          </Link>
        </header>

        <section className="py-14 text-center">
          <p className="text-sm font-semibold uppercase tracking-widest text-teal-300">United Kingdom</p>
          <h1 className="mt-3 text-4xl font-extrabold md:text-5xl">Choose a monthly plan</h1>
          <p className="mx-auto mt-4 max-w-2xl text-slate-300">
            Every plan starts with a 14-day free trial for eligible new subscribers, then renews monthly.
            No annual plans. A PayPal payment method is required to start the trial.
          </p>
          <p className="mx-auto mt-3 max-w-2xl text-sm text-slate-400">
            The trial is available once per account. If you have already used a MedWallet free trial,
            your monthly subscription starts immediately.
          </p>
        </section>

        {!checkoutAvailable && !loading && (
          <p role="status" className="mx-auto mb-6 max-w-3xl rounded-xl border border-amber-400/30 bg-amber-400/10 p-4 text-center text-sm text-amber-100">
            PayPal checkout is not active yet. Subscription buttons will be enabled once the PayPal account,
            monthly billing plans and webhook are configured.
          </p>
        )}
        {message && (
          <p role="alert" className="mx-auto mb-6 max-w-3xl rounded-xl border border-red-400/30 bg-red-400/10 p-4 text-center text-sm text-red-100">
            {message}
          </p>
        )}

        {loading ? (
          <div className="flex justify-center py-16"><Loader2 className="h-7 w-7 animate-spin text-teal-300" /></div>
        ) : plans.length === 0 ? (
          <p role="status" className="rounded-xl border border-slate-800 bg-slate-900 p-6 text-center text-slate-300">
            UK plans are not available at the moment.
          </p>
        ) : (
          <div className="grid gap-5 md:grid-cols-3">
            {plans.map((plan) => {
              const isStarting = startingSlug === plan.slug;
              return (
                <article
                  key={plan.slug}
                  className={`relative rounded-2xl border bg-slate-900/80 p-6 ${
                    plan.badge ? 'border-teal-400 shadow-lg shadow-teal-500/10' : 'border-slate-800'
                  }`}
                >
                  {plan.badge && (
                    <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-teal-400 px-3 py-1 text-xs font-bold text-slate-950">
                      {plan.badge}
                    </span>
                  )}
                  <h2 className="text-xl font-bold">{plan.name}</h2>
                  <p className="mt-2 min-h-12 text-sm text-slate-400">{plan.description}</p>
                  <p className="mt-6 text-4xl font-extrabold">
                    {formatCurrency(plan.price_gbp, 'GBP')}
                    <span className="ml-1 text-sm font-normal text-slate-400">/ month</span>
                  </p>
                  <p className="mt-2 text-sm font-semibold text-teal-300">
                    {plan.trial_days}-day free trial
                  </p>
                  <ul className="my-6 space-y-3">
                    {(Array.isArray(plan.features) ? plan.features : []).map((feature) => (
                      <li key={feature} className="flex gap-2 text-sm text-slate-200">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-300" />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                  <button
                    type="button"
                    onClick={() => void startSubscription(plan)}
                    disabled={Boolean(startingSlug) || !checkoutAvailable}
                    className="inline-flex w-full items-center justify-center rounded-full bg-teal-400 px-5 py-3 font-semibold text-slate-950 transition-colors hover:bg-teal-300 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isStarting ? 'Opening PayPal…' : 'Continue with PayPal'}
                  </button>
                </article>
              );
            })}
          </div>
        )}

        <p className="mx-auto mt-8 max-w-3xl text-center text-xs leading-relaxed text-slate-500">
          After the trial, PayPal charges the displayed monthly price until cancelled. Cancel at any time
          from your subscriptions page. MedWallet does not replace the NHS, your GP or emergency services.
        </p>
        <div className="mt-8 text-center">
          <Link to="/uk" className="text-sm text-teal-300 hover:text-teal-200">Back to MedWallet UK</Link>
        </div>
      </div>
    </main>
  );
}
