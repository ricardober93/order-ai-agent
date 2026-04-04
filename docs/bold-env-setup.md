# Bold Environment Setup

This guide explains where each Bold-related variable comes from and which values are owned by the application or deployment.

## Variable Sources

| Variable | Source | Notes |
| --- | --- | --- |
| `BOLD_API_KEY` | Bold dashboard / integration activation | Provider credential used to authenticate requests to the Bold API. |
| `BOLD_SECRET_KEY` | Bold dashboard / integration activation | Provider secret used to verify webhook signatures. Do not commit or share it. |
| `BOLD_BASE_URL` | Optional deployment override | Defaults to `https://integrations.api.bold.co`. Only set this if Bold instructs you to use a different API base URL. |
| `BOLD_WEBHOOK_SIGNATURE_HEADER` | Optional deployment override | Defaults to `x-bold-signature`. Use this only if the inbound webhook header name differs in your environment. |
| `BOLD_CALLBACK_URL` | Your deployment / public app URL | The preferred callback URL for Bold payment links. If omitted, the app falls back to `PUBLIC_BASE_URL`. |
| `PUBLIC_BASE_URL` | Your deployment / public app URL | Fallback used when `BOLD_CALLBACK_URL` is empty. |

## How To Obtain the Provider Values

1. Log in to the Bold account that owns the payment integration.
2. Open the integration or activation area where Bold exposes the API keys.
3. Copy the identity key into `BOLD_API_KEY`.
4. Copy the secret key into `BOLD_SECRET_KEY`.
5. Keep both values out of source control and local screenshots.

If Bold gives you separate test and production credentials, store the pair that matches the environment you are configuring.

## How To Choose the Callback URL

The callback URL should point to the public endpoint that receives Bold payment updates.

Recommended format:

```text
https://<your-public-domain>/webhooks/bold
```

Use `BOLD_CALLBACK_URL` when you want the value to be explicit in the environment. Leave it empty when you want the runtime to fall back to `PUBLIC_BASE_URL`.

## How To Configure the Webhook Header

The application reads the webhook signature from `x-bold-signature` by default.

Set `BOLD_WEBHOOK_SIGNATURE_HEADER` only if the incoming header name differs. When you set it, the controller will check that header first and then fall back to the common Bold header names.

## Quick Sanity Check

After configuring the variables:

1. Start the app.
2. Create a Bold payment link.
3. Confirm the generated link uses the expected callback URL.
4. Send a webhook event and verify the signature is accepted.

