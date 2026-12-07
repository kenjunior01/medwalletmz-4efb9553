# UK monthly PayPal subscriptions

The UK plans are monthly only: Basic £4.99, Family £7.99 and Premium £12.99. Eligible accounts receive one 14-day trial; PayPal then renews at the plan's monthly GBP price. Accounts that have already used a MedWallet free trial are sent to the no-trial PayPal plan.

## 1. Create PayPal billing plans

In the PayPal business account for the selected environment, create one product and these six billing plans:

| Secret name | Price and billing cycles |
|---|---|
| `PAYPAL_UK_PLAN_BASIC_TRIAL` | 14-day £0 trial, then £4.99 every month |
| `PAYPAL_UK_PLAN_BASIC_STANDARD` | £4.99 every month, no trial |
| `PAYPAL_UK_PLAN_FAMILY_TRIAL` | 14-day £0 trial, then £7.99 every month |
| `PAYPAL_UK_PLAN_FAMILY_STANDARD` | £7.99 every month, no trial |
| `PAYPAL_UK_PLAN_PREMIUM_TRIAL` | 14-day £0 trial, then £12.99 every month |
| `PAYPAL_UK_PLAN_PREMIUM_STANDARD` | £12.99 every month, no trial |

For trial plans, configure a `TRIAL` cycle with a 14-day interval and one cycle, followed by a `REGULAR` monthly cycle. For standard plans, configure one unlimited monthly `REGULAR` cycle. Use GBP, set the failed-payment action to suspend, and do not add annual cycles. Copy each PayPal plan ID into the matching secret.

Create separate plan IDs in PayPal Sandbox and Live. Never put PayPal client secrets in Vite environment variables or browser code.

## 2. Configure server-side secrets

Set these Supabase Edge Function secrets for the chosen environment:

- `PAYPAL_CLIENT_ID`
- `PAYPAL_CLIENT_SECRET`
- `PAYPAL_WEBHOOK_ID`
- `PAYPAL_ENVIRONMENT` (`sandbox` for testing; `live` for production)
- `MEDWALLET_PUBLIC_URL` (for example, `https://medwalletmz.online`)
- The six plan ID secrets listed above

Set secrets with the Supabase CLI or dashboard. The client secret and webhook ID must remain server-side.

## 3. Register the webhook

In the same PayPal environment, register:

`https://<your-supabase-project>.supabase.co/functions/v1/uk-paypal-webhook`

Subscribe to these events:

- `BILLING.SUBSCRIPTION.ACTIVATED`
- `BILLING.SUBSCRIPTION.CANCELLED`
- `BILLING.SUBSCRIPTION.EXPIRED`
- `BILLING.SUBSCRIPTION.SUSPENDED`
- `BILLING.SUBSCRIPTION.PAYMENT.FAILED`
- `BILLING.SUBSCRIPTION.UPDATED`
- `PAYMENT.SALE.COMPLETED`

Save the webhook ID as `PAYPAL_WEBHOOK_ID`. The webhook verifies PayPal's signature and fetches the subscription from PayPal before changing local status.

## 4. Deploy and test

Apply the database migration and deploy both Edge Functions. The code and a successful build do not prove that PayPal is operational; complete these checks in Sandbox before enabling production checkout:

- Start a new eligible user's trial, approve it in PayPal, and confirm the trial and later monthly billing state.
- Cancel before approval and verify no paid access is granted.
- Test cancellation in MedWallet and in PayPal, then sign out and back in to verify the persisted status.
- Exercise failed payment, suspension, expiry, renewal, and a returning account that is not eligible for another trial.
- Deliver duplicate webhooks and verify they do not create duplicate subscriptions or grant access twice.
- Verify that plan changes, country changes, and unconfirmed browser returns cannot activate or change paid access.
- Confirm how refunds are handled operationally; do not treat a refund as complete until PayPal and MedWallet records agree.

Only switch to Live after Sandbox webhook delivery and every subscription state transition have been verified. A low-value Live transaction still requires an authorised operator and must be reconciled or refunded through the supported PayPal process. No real transaction can be validated from this repository without the configured PayPal account, secrets, deployed functions, and explicit operator approval.

## 5. UK triage release gate

The UK triage experience includes a deterministic local fallback and emergency contacts, but keyword rules are not a clinically validated triage system. Have the UK guidance, wording, and escalation behaviour reviewed by a qualified UK clinician before public use. Verify the deployed `ai-triage` function and test, at minimum, severe chest pain with breathing difficulty, stroke symptoms, pregnancy with heavy bleeding, suicidal thoughts, high fever with persistent vomiting, mild nasal congestion, symptoms lasting several weeks, empty input, and negated symptoms. Confirm that 999/112 are presented for emergencies and NHS 111 only for urgent, non-emergency advice.

Until all required secrets, plan IDs and the webhook are configured, the UK checkout page reports that PayPal checkout is unavailable and does not create a subscription.
