import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2 } from '@/components/icons/lucide-compat';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { formatCurrency } from '@/lib/currency';

interface UkSubscription {
  id: string;
  plan_slug: string;
  status: string;
  has_trial: boolean;
  trial_ends_at: string | null;
  next_billing_at: string | null;
  cancelled_at: string | null;
  created_at: string;
  plan: { name: string; price_gbp: number } | null;
}

const statusLabels: Record<string, string> = {
  pending: 'Awaiting PayPal approval',
  trialing: 'Free trial active',
  active: 'Active',
  past_due: 'Payment needs attention',
  cancelled: 'Cancelled',
  expired: 'Expired',
  failed: 'Payment setup failed',
};

function formatDate(value: string | null) {
  if (!value) return null;
  return new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium' }).format(new Date(value));
}

export default function UkSubscriptions() {
  const { user } = useAuth();
  const [subscriptions, setSubscriptions] = useState<UkSubscription[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    let active = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const load = async (attempt = 0) => {
      const { data, error } = await (supabase as any)
        .from('uk_subscriptions')
        .select('id, plan_slug, status, has_trial, trial_ends_at, next_billing_at, cancelled_at, created_at, plan:uk_subscription_plans(name, price_gbp)')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (!active) return;
      if (error) {
        setMessage('We could not load your subscriptions. Please refresh the page.');
        setLoading(false);
        return;
      }

      const rows: UkSubscription[] = data ?? [];
      setSubscriptions(rows);
      setLoading(false);
      if (attempt < 15 && rows.some((subscription) => subscription.status === 'pending')) {
        timer = setTimeout(() => { void load(attempt + 1); }, 3000);
      }
    };

    setLoading(true);
    void load();
    return () => {
      active = false;
      if (timer) clearTimeout(timer);
    };
  }, [user]);

  const cancelSubscription = async (subscriptionId: string) => {
    setMessage(null);
    setCancellingId(subscriptionId);
    try {
      const { data, error } = await supabase.functions.invoke('uk-paypal-subscriptions', {
        body: { action: 'cancel', subscription_id: subscriptionId },
      });
      if (error || data?.cancelled !== true) {
        setMessage('We could not cancel this subscription with PayPal. Please try again or contact support.');
        return;
      }

      const { data: refreshed, error: refreshError } = await (supabase as any)
        .from('uk_subscriptions')
        .select('id, plan_slug, status, has_trial, trial_ends_at, next_billing_at, cancelled_at, created_at, plan:uk_subscription_plans(name, price_gbp)')
        .eq('user_id', user?.id)
        .order('created_at', { ascending: false });
      if (refreshError) {
        setMessage('PayPal cancelled the subscription, but its latest status could not be loaded. Refresh this page shortly.');
      } else {
        setSubscriptions(refreshed ?? []);
      }
    } catch {
      setMessage('We could not reach PayPal to cancel this subscription. Please try again.');
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <main lang="en-GB" className="min-h-screen bg-slate-950 px-5 py-10 text-white">
      <div className="mx-auto max-w-4xl">
        <header className="flex items-center justify-between gap-4">
          <Link to="/uk" className="text-xl font-bold">MedWallet</Link>
          <Link to="/uk/plans" className="text-sm text-teal-300 hover:text-teal-200">View monthly plans</Link>
        </header>

        <section className="py-12">
          <h1 className="text-3xl font-extrabold md:text-4xl">Your UK subscriptions</h1>
          <p className="mt-3 text-slate-400">Manage your monthly plan and cancel future PayPal renewals at any time.</p>
        </section>

        {!user && (
          <div className="rounded-xl border border-slate-800 bg-slate-900 p-6 text-center">
            <p>Please sign in to view and manage subscriptions.</p>
            <Link to="/auth" className="mt-4 inline-block text-teal-300 hover:text-teal-200">Sign in</Link>
          </div>
        )}
        {message && (
          <p role="alert" className="mb-5 rounded-xl border border-amber-400/30 bg-amber-400/10 p-4 text-sm text-amber-100">
            {message}
          </p>
        )}
        {user && loading && (
          <div className="flex justify-center py-16"><Loader2 className="h-7 w-7 animate-spin text-teal-300" /></div>
        )}
        {user && !loading && subscriptions.length === 0 && (
          <div className="rounded-xl border border-slate-800 bg-slate-900 p-6 text-center text-slate-300">
            You do not have a UK subscription yet.
            <div className="mt-4"><Link to="/uk/plans" className="text-teal-300 hover:text-teal-200">Browse monthly plans</Link></div>
          </div>
        )}

        <div className="space-y-4">
          {subscriptions.map((subscription) => {
            const isOpen = ['pending', 'trialing', 'active', 'past_due'].includes(subscription.status);
            return (
              <article key={subscription.id} className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <h2 className="text-xl font-bold">{subscription.plan?.name ?? subscription.plan_slug}</h2>
                    <p className="mt-1 text-sm text-slate-400">
                      {subscription.plan
                        ? `${formatCurrency(subscription.plan.price_gbp, 'GBP')} per month`
                        : 'Monthly UK subscription'}
                    </p>
                  </div>
                  <span className="rounded-full bg-slate-800 px-3 py-1 text-sm text-teal-200">
                    {statusLabels[subscription.status] ?? subscription.status}
                  </span>
                </div>
                {subscription.status === 'pending' && (
                  <p className="mt-4 text-sm text-slate-300">
                    Waiting for PayPal to confirm your subscription. This page checks for updates automatically.
                  </p>
                )}
                {subscription.status === 'trialing' && subscription.trial_ends_at && (
                  <p className="mt-4 text-sm text-slate-300">
                    Your free trial ends on {formatDate(subscription.trial_ends_at)}. After that, PayPal will bill the monthly price above.
                  </p>
                )}
                {subscription.next_billing_at && subscription.status === 'active' && (
                  <p className="mt-4 text-sm text-slate-300">
                    Next billing date: {formatDate(subscription.next_billing_at)}.
                  </p>
                )}
                {isOpen && (
                  <button
                    type="button"
                    onClick={() => void cancelSubscription(subscription.id)}
                    disabled={cancellingId === subscription.id}
                    className="mt-5 rounded-full border border-slate-600 px-4 py-2 text-sm font-medium text-slate-200 hover:border-red-400 hover:text-red-200 disabled:opacity-50"
                  >
                    {cancellingId === subscription.id ? 'Cancelling…' : 'Cancel subscription'}
                  </button>
                )}
              </article>
            );
          })}
        </div>

        <p className="mt-8 text-xs leading-relaxed text-slate-500">
          Cancelling stops future PayPal renewals. Subscription status is updated after PayPal confirms the change.
        </p>
      </div>
    </main>
  );
}
