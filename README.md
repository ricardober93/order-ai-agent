# order-ai-agent

WhatsApp order bot built on `@wabot-dev/framework`.

## Requirements

- Node.js 20+
- PostgreSQL
- OpenAI-compatible LLM endpoint
- WhatsApp Cloud API credentials when `BOT_CHANNEL=whatsapp`

## Environment

Copy `.env.example` to `.env` and fill in the required values.

### Required for all runs

- `DATABASE_URL`
- `WABOT_LLM_URL`
- `WABOT_API_KEY`

### Required for WhatsApp channel

- `BOT_CHANNEL=whatsapp`
- `WHATSAPP_BUSINESS_NUMBER`
- `WHATSAPP_BUSINESS_NUMBER_ID`
- `WHATSAPP_ACCOUNT_ID`
- `WHATSAPP_ACCESS_TOKEN`
- `WHATSAPP_APP_SECRET`
- `WHATSAPP_HOOK_TOKEN`
- `WHATSAPP_HOOK_SLUG`

### Recommended for notifications

- `ADMIN_PHONE_NUMBER`

### Bold payments

- `BOLD_API_KEY`
- `BOLD_SECRET_KEY`
- `BOLD_BASE_URL`
- `BOLD_WEBHOOK_SIGNATURE_HEADER`
- `BOLD_CALLBACK_URL`

## Run

```bash
npm install
npm run dev
```

Use `BOT_CHANNEL=cmd` for the CLI/chat flow and `BOT_CHANNEL=whatsapp` for the WhatsApp channel.

## Scripts

- `npm run tsc`
- `npm run test:unit`
- `npm run test:integration:neon`
- `npm run test:ci`

## Bootstrap behavior

- `BOT_CHANNEL=cmd` keeps the current command/chat flow.
- `BOT_CHANNEL=whatsapp` validates `WHATSAPP_BUSINESS_NUMBER` before loading the WhatsApp controller.
- Notification delivery now uses a transport adapter instead of logging to console.
- Bold webhook requests are validated with the configured signature header before marking an order as paid.

## Notes

- The integration suite skips Neon repository tests when `NEON_TEST_DATABASE_URL` is missing.
- The runtime may emit `punycode` deprecation warnings from transitive dependencies. They are known and do not block execution.
