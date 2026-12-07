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

Apply the database migration and deploy both Edge Functions. Test the complete lifecycle in PayPal Sandbox first: approve a new trial, verify the trial state, confirm a monthly payment, cancel from the MedWallet subscriptions page, and test a returning account without a trial. Switch to Live only after webhook delivery and subscription status changes have been verified.

Until all required secrets, plan IDs and the webhook are configured, the UK checkout page reports that PayPal checkout is unavailable and does not create a subscription.
