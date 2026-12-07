import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import {
  PayPalApiError,
  paypalAccessToken,
  paypalApi,
  paypalIsConfigured,
  paypalBillingPlanMatches,
  paypalPlanId,
  publicAppUrl,
  isUkPlanSlug,
  type UkPlanSlug,
} from '../_shared/paypal.ts'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
function respond(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return respond({ error: 'method_not_allowed' }, 405)

  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    return respond({ error: 'service_not_configured' }, 503)
  }

  let payload: Record<string, unknown>
  try {
    payload = await req.json()
  } catch {
    return respond({ error: 'invalid_json' }, 400)
  }

  if (payload.action === 'availability') {
    return respond({ available: paypalIsConfigured() })
  }

  const authorization = req.headers.get('Authorization')
  if (!authorization?.startsWith('Bearer ')) return respond({ error: 'unauthorized' }, 401)
  const accessToken = authorization.slice('Bearer '.length)
  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authorization } },
  })
  const { data: claims, error: claimsError } = await userClient.auth.getClaims(accessToken)
  const userId = claims?.claims?.sub
  if (claimsError || typeof userId !== 'string') return respond({ error: 'unauthorized' }, 401)

  const serviceClient = createClient(supabaseUrl, serviceRoleKey)

  if (payload.action === 'create') {
    if (!isUkPlanSlug(payload.plan_slug)) {
      return respond({ error: 'invalid_plan' }, 400)
    }
    if (!paypalIsConfigured()) return respond({ error: 'paypal_not_configured' }, 503)

    let returnUrl: string
    let cancelUrl: string
    try {
      returnUrl = publicAppUrl('/uk/subscriptions')
      cancelUrl = publicAppUrl('/uk/plans?checkout=cancelled')
    } catch {
      return respond({ error: 'paypal_not_configured' }, 503)
    }

    const slug: UkPlanSlug = payload.plan_slug
    const { data: request, error: requestError } = await userClient.rpc(
      'create_uk_subscription_request',
      { p_plan_slug: slug },
    )
    if (requestError) {
      console.error('Unable to create UK subscription request', requestError.message)
      return respond({ error: 'subscription_request_failed' }, 500)
    }
    if (!request?.success) {
      const error = request?.error === 'subscription_already_open' ? 'subscription_already_open' : 'plan_not_available'
      return respond({ error }, 409)
    }

    const subscriptionId = request.subscription_id as string
    const hasTrial = request.has_trial === true
    const { data: plan, error: planError } = await serviceClient
      .from('uk_subscription_plans')
      .select('slug, price_gbp, is_active')
      .eq('slug', slug)
      .eq('is_active', true)
      .maybeSingle()
    if (planError || !plan) {
      if (planError) console.error('Unable to load UK subscription plan', planError.message)
      await serviceClient.rpc('fail_uk_subscription_request', { p_subscription_id: subscriptionId })
      return respond({ error: 'plan_not_available' }, planError ? 500 : 404)
    }

    const providerPlanId = paypalPlanId(slug, hasTrial)
    if (!providerPlanId) {
      await serviceClient.rpc('fail_uk_subscription_request', { p_subscription_id: subscriptionId })
      return respond({ error: 'paypal_plan_not_configured' }, 503)
    }

    let providerSubscriptionRequestSent = false
    try {
      const token = await paypalAccessToken()
      const providerPlan = await paypalApi<{
        status?: string
        billing_cycles?: Array<{
          frequency?: { interval_unit?: string; interval_count?: number }
          tenure_type?: string
          total_cycles?: number
          pricing_scheme?: {
            fixed_price?: { currency_code?: string; value?: string }
            setup_fee?: { currency_code?: string; value?: string }
          }
        }>
      }>(token, `/v1/billing/plans/${encodeURIComponent(providerPlanId)}`)
      if (!paypalBillingPlanMatches(providerPlan, plan.price_gbp, hasTrial)) {
        const { error: failError } = await serviceClient.rpc('fail_uk_subscription_request', {
          p_subscription_id: subscriptionId,
        })
        if (failError) console.error('Unable to close misconfigured PayPal plan request', failError.message)
        return respond({ error: 'paypal_plan_misconfigured' }, 503)
      }

      providerSubscriptionRequestSent = true
      const providerSubscription = await paypalApi<{
        id?: string
        plan_id?: string
        links?: Array<{ rel?: string; href?: string }>
      }>(token, '/v1/billing/subscriptions', {
        method: 'POST',
        requestId: subscriptionId,
        body: {
          plan_id: providerPlanId,
          custom_id: subscriptionId,
          application_context: {
            brand_name: 'MedWallet',
            locale: 'en-GB',
            user_action: 'SUBSCRIBE_NOW',
            shipping_preference: 'NO_SHIPPING',
            return_url: returnUrl,
            cancel_url: cancelUrl,
          },
        },
      })
      if (!providerSubscription?.id || providerSubscription.plan_id !== providerPlanId) {
        return respond({ error: 'paypal_subscription_not_created' }, 502)
      }

      const { error: saveError } = await serviceClient.rpc('set_uk_paypal_subscription', {
        p_subscription_id: subscriptionId,
        p_paypal_subscription_id: providerSubscription.id,
        p_paypal_plan_id: providerPlanId,
      })
      if (saveError) {
        console.error('Unable to save PayPal subscription link', saveError.message)
        return respond({ error: 'paypal_subscription_not_saved' }, 500)
      }

      const approvalLink = providerSubscription.links?.find((link) => link.rel === 'approve')?.href
      if (!approvalLink) return respond({ error: 'paypal_approval_link_missing' }, 502)
      const approvalUrl = new URL(approvalLink)
      if (
        approvalUrl.protocol !== 'https:'
        || (approvalUrl.hostname !== 'paypal.com' && !approvalUrl.hostname.endsWith('.paypal.com'))
      ) {
        return respond({ error: 'paypal_approval_link_invalid' }, 502)
      }

      return respond({
        approval_url: approvalUrl.toString(),
        subscription_id: subscriptionId,
        trial_days: hasTrial ? request.trial_days : 0,
        price_gbp: plan.price_gbp,
      })
    } catch (error) {
      const requestFailedDefinitively = error instanceof PayPalApiError
        && (!providerSubscriptionRequestSent || (error.status >= 400 && error.status < 500))
      if (requestFailedDefinitively) {
        const { error: failError } = await serviceClient.rpc('fail_uk_subscription_request', {
          p_subscription_id: subscriptionId,
        })
        if (failError) console.error('Unable to close failed PayPal request', failError.message)
      }
      console.error('PayPal subscription creation failed', error instanceof Error ? error.message : 'unknown error')
      return respond({ error: 'paypal_subscription_creation_failed' }, 502)
    }
  }

  if (payload.action === 'cancel') {
    if (typeof payload.subscription_id !== 'string') {
      return respond({ error: 'invalid_subscription_id' }, 400)
    }
    const { data: subscription, error: subscriptionError } = await userClient
      .from('uk_subscriptions')
      .select('id, status, paypal_subscription_id')
      .eq('id', payload.subscription_id)
      .eq('user_id', userId)
      .maybeSingle()
    if (subscriptionError || !subscription) return respond({ error: 'subscription_not_found' }, 404)
    if (subscription.status === 'cancelled') return respond({ cancelled: true })

    if (!subscription.paypal_subscription_id) {
      const { error } = await serviceClient.rpc('fail_uk_subscription_request', {
        p_subscription_id: subscription.id,
      })
      if (error) return respond({ error: 'subscription_could_not_be_cancelled' }, 500)
      return respond({ cancelled: true })
    }

    try {
      const token = await paypalAccessToken()
      await paypalApi(token, `/v1/billing/subscriptions/${encodeURIComponent(subscription.paypal_subscription_id)}/cancel`, {
        method: 'POST',
        body: { reason: 'Cancelled by the subscriber' },
      })
      const { error } = await serviceClient.rpc('cancel_uk_paypal_subscription', {
        p_subscription_id: subscription.id,
      })
      if (error) {
        console.error('PayPal cancelled but local subscription status could not be updated', error.message)
        return respond({ error: 'subscription_status_update_failed' }, 500)
      }
      return respond({ cancelled: true })
    } catch (error) {
      console.error('PayPal cancellation failed', error instanceof Error ? error.message : 'unknown error')
      return respond({ error: 'paypal_cancellation_failed' }, 502)
    }
  }

  return respond({ error: 'invalid_action' }, 400)
})
