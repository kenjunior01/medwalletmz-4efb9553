import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import {
  paypalAccessToken,
  paypalApi,
  paypalPlanId,
  verifyPaypalWebhook,
  isUkPlanSlug,
} from '../_shared/paypal.ts'

const handledEvents = new Set([
  'BILLING.SUBSCRIPTION.ACTIVATED',
  'BILLING.SUBSCRIPTION.CANCELLED',
  'BILLING.SUBSCRIPTION.EXPIRED',
  'BILLING.SUBSCRIPTION.SUSPENDED',
  'BILLING.SUBSCRIPTION.PAYMENT.FAILED',
  'BILLING.SUBSCRIPTION.UPDATED',
  'PAYMENT.SALE.COMPLETED',
])

function respond(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok')
  if (req.method !== 'POST') return respond({ error: 'method_not_allowed' }, 405)

  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!supabaseUrl || !serviceRoleKey) return respond({ error: 'service_not_configured' }, 503)

  let event: {
    id?: string
    event_type?: string
    resource?: { id?: string; billing_agreement_id?: string; custom_id?: string }
  }
  try {
    event = await req.json()
  } catch {
    return respond({ error: 'invalid_json' }, 400)
  }
  if (typeof event.id !== 'string' || typeof event.event_type !== 'string' || !event.resource) {
    return respond({ error: 'invalid_event' }, 400)
  }

  let token: string
  try {
    token = await paypalAccessToken()
    const verified = await verifyPaypalWebhook(token, req.headers, event)
    if (!verified) return respond({ error: 'invalid_webhook_signature' }, 401)
  } catch (error) {
    console.error('PayPal webhook verification failed', error instanceof Error ? error.message : 'unknown error')
    return respond({ error: 'webhook_verification_failed' }, 502)
  }

  if (!handledEvents.has(event.event_type)) return respond({ received: true })

  const paypalSubscriptionId = event.resource.billing_agreement_id || event.resource.id
  if (!paypalSubscriptionId) return respond({ error: 'subscription_id_missing' }, 400)

  const serviceClient = createClient(supabaseUrl, serviceRoleKey)
  let { data: subscription, error: lookupError } = await serviceClient
    .from('uk_subscriptions')
    .select('id, plan_slug, has_trial, paypal_subscription_id, paypal_plan_id')
    .eq('paypal_subscription_id', paypalSubscriptionId)
    .maybeSingle()
  if (lookupError) {
    console.error('PayPal subscription lookup failed', lookupError.message)
    return respond({ error: 'subscription_lookup_failed' }, 500)
  }

  if (!subscription && event.resource.custom_id && /^[0-9a-f-]{36}$/i.test(event.resource.custom_id)) {
    const fallback = await serviceClient
      .from('uk_subscriptions')
      .select('id, plan_slug, has_trial, paypal_subscription_id, paypal_plan_id')
      .eq('id', event.resource.custom_id)
      .maybeSingle()
    subscription = fallback.data
    lookupError = fallback.error
  }
  if (lookupError) {
    console.error('PayPal subscription lookup failed', lookupError.message)
    return respond({ error: 'subscription_lookup_failed' }, 500)
  }
  if (!subscription) return respond({ error: 'subscription_not_found' }, 404)

  try {
    if (!isUkPlanSlug(subscription.plan_slug)) return respond({ error: 'invalid_subscription_plan' }, 400)
    const expectedPlanId = paypalPlanId(subscription.plan_slug, subscription.has_trial)
    if (!expectedPlanId) return respond({ error: 'paypal_plan_not_configured' }, 503)

    const remote = await paypalApi<{
      id?: string
      custom_id?: string
      plan_id?: string
      status?: string
      start_time?: string
      billing_info?: { next_billing_time?: string }
    }>(token, `/v1/billing/subscriptions/${encodeURIComponent(paypalSubscriptionId)}`)

    if (
      !remote
      || remote.id !== paypalSubscriptionId
      || remote.custom_id !== subscription.id
      || remote.plan_id !== expectedPlanId
    ) {
      return respond({ error: 'paypal_subscription_mismatch' }, 403)
    }
    if (
      event.event_type !== 'BILLING.SUBSCRIPTION.PAYMENT.FAILED'
      && !['ACTIVE', 'CANCELLED', 'SUSPENDED', 'EXPIRED'].includes(remote.status ?? '')
    ) {
      return respond({ received: true })
    }

    if (!subscription.paypal_subscription_id) {
      const { error: saveError } = await serviceClient.rpc('set_uk_paypal_subscription', {
        p_subscription_id: subscription.id,
        p_paypal_subscription_id: paypalSubscriptionId,
        p_paypal_plan_id: expectedPlanId,
      })
      if (saveError) {
        console.error('PayPal webhook could not link subscription', saveError.message)
        return respond({ error: 'subscription_link_failed' }, 500)
      }
    }

    const providerStatus = event.event_type === 'BILLING.SUBSCRIPTION.PAYMENT.FAILED'
      ? 'PAST_DUE'
      : remote.status
    if (typeof providerStatus !== 'string') return respond({ error: 'paypal_status_missing' }, 502)

    const { error: applyError } = await serviceClient.rpc('apply_uk_paypal_event', {
      p_event_id: event.id,
      p_event_type: event.event_type,
      p_subscription_id: subscription.id,
      p_paypal_subscription_id: paypalSubscriptionId,
      p_paypal_plan_id: expectedPlanId,
      p_provider_status: providerStatus,
      p_started_at: remote.start_time ?? null,
      p_next_billing_at: remote.billing_info?.next_billing_time ?? null,
    })
    if (applyError) {
      console.error('PayPal event could not update subscription', applyError.message)
      return respond({ error: 'subscription_update_failed' }, 500)
    }
    return respond({ received: true })
  } catch (error) {
    console.error('PayPal webhook processing failed', error instanceof Error ? error.message : 'unknown error')
    return respond({ error: 'webhook_processing_failed' }, 502)
  }
})
