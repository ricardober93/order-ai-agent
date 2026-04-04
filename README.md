# order-ai-agent

WhatsApp order bot built on `@wabot-dev/framework`.

## Requirements

- Node.js 20+
- PostgreSQL
- OpenAI-compatible LLM endpoint
- WhatsApp Cloud API credentials when `BOT_CHANNEL=whatsapp`

## Environment

Copy `.env.example` to `.env` and fill in the required values.

For Bold-specific setup, use [docs/bold-env-setup.md](/Users/ricardobermudez/dev/wabot/order-ai-agent/docs/bold-env-setup.md).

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
- `PUBLIC_BASE_URL` fallback for the callback when `BOLD_CALLBACK_URL` is empty

### Media storage

- `MEDIA_STORAGE_PROVIDER=local|supabase`
- `MEDIA_STORAGE_DIR`
- `MEDIA_PUBLIC_BASE_URL`
- `MEDIA_MAX_FILE_SIZE_BYTES`
- `MEDIA_ALLOWED_MIME_TYPES`

### Supabase media

- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `SUPABASE_BUCKET_NAME`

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

## TDD Policy

- Follow the strict policy in [docs/tdd-policy.md](/Users/ricardobermudez/dev/wabot/order-ai-agent/docs/tdd-policy.md).
- Every functional PR should include a failing test first, the minimal implementation, and the evidence used to verify the change.
- The CI workflow always runs `Unit Tests`, and the `Integration Tests (Neon)` job becomes mandatory for sensitive changes that touch payments, webhooks, persistence, bootstrapping, or infrastructure.
- If `NEON_TEST_DATABASE_URL` is missing for a sensitive change, the change is not considered fully validated.
- The Neon integration suite is serialized with `--test-concurrency=1` to avoid DDL contention.

## Bootstrap behavior

- `BOT_CHANNEL=cmd` keeps the current command/chat flow.
- `BOT_CHANNEL=whatsapp` validates `WHATSAPP_BUSINESS_NUMBER` before loading the WhatsApp controller.
- Notification delivery now uses a transport adapter instead of logging to console.
- Bold webhook requests are validated with the configured signature header before marking an order as paid.
- Media storage defaults to local filesystem unless `MEDIA_STORAGE_PROVIDER=supabase`.
- The Supabase provider uses the configured bucket and expects a public base URL for product images.

## Media setup

- Use local storage for development unless you want to test uploads against Supabase.
- Set `MEDIA_STORAGE_PROVIDER=supabase` only when `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `SUPABASE_BUCKET_NAME` are configured.
- The MVP example bucket name is `wabot-media-3a3058`.
- If you use Supabase in production, point `MEDIA_PUBLIC_BASE_URL` at the public object URL for that bucket.

See the verification gate policy and operational readiness notes for the current MVP release criteria.

## PR Checklist

Use the checklist in [docs/tdd-policy.md](/Users/ricardobermudez/dev/wabot/order-ai-agent/docs/tdd-policy.md) or the GitHub PR template in [.github/pull_request_template.md](/Users/ricardobermudez/dev/wabot/order-ai-agent/.github/pull_request_template.md).

## Branch Protection Checklist

Use this when reviewing or updating `main` protection in GitHub:

- [ ] Require a pull request before merging
- [ ] Require status checks to pass before merging
- [ ] Required checks:
  - [ ] `Unit Tests`
  - [ ] `Integration Tests (Neon)`
- [ ] Require conversation resolution before merging
- [ ] Dismiss stale pull request approvals when new commits are pushed
- [ ] Restrict who can push to matching branches
- [ ] Do not allow bypassing the above settings

## Notes

- The integration suite skips Neon repository tests when `NEON_TEST_DATABASE_URL` is missing.
- The runtime may emit `punycode` deprecation warnings from transitive dependencies. They are known and do not block execution.
