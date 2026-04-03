## Context

The current codebase can create Bold payment links and verify Bold webhook signatures, but there is no HTTP endpoint that receives Bold webhook deliveries and completes an order when payment is confirmed. The app runtime is also chat-only today, so the webhook flow needs a transport entrypoint in addition to the existing domain and application logic.

The relevant existing pieces are:
- `BoldClient.verifyWebhookSignature(...)` already implements Bold signature validation.
- `OrderService.markOrderAsPaid(paymentId)` already performs the domain transition and admin notification.
- `OrderRepository.findByPaymentId(...)` already resolves the order from the payment correlation key.
- The `Order` entity already models `paid` and `paymentStatus = completed`.

## Goals / Non-Goals

**Goals:**
- Receive Bold payment webhooks over HTTP.
- Validate webhook authenticity before processing.
- Resolve the matching order by `paymentId` and mark it as paid when Bold reports a successful payment.
- Handle retries safely without duplicate side effects.
- Ignore non-final payment statuses without changing order state.

**Non-Goals:**
- Building a general-purpose public API for the application.
- Replacing the existing chat/WhatsApp runtime.
- Introducing a full payments abstraction for multiple providers.
- Persisting a full webhook event log unless required later for observability or reconciliation.

## Decisions

### 1) Add a dedicated webhook entrypoint instead of mixing it into the chat bootstrap
Use a small HTTP server or handler dedicated to Bold webhooks, rather than extending the chat controller bootstrap.

**Rationale:** The current runtime only starts chat controllers. Keeping the webhook separate avoids coupling transport concerns to the conversation runtime and makes the new capability easier to test.

**Alternatives considered:**
- **Reuse the chat bootstrap:** rejected because it does not currently expose HTTP routes.
- **Introduce a full web framework now:** possible, but heavier than needed for a single webhook endpoint.

### 2) Centralize Bold status interpretation in a pure mapping function
Convert Bold webhook status values into a narrow internal outcome such as `approved`, `ignored`, or `failed`.

**Rationale:** This prevents status handling from being scattered across the HTTP layer and the order service. It also makes Bold-specific status changes easier to test.

**Alternatives considered:**
- **Inline status checks in the handler:** rejected because it spreads provider rules across layers.
- **Store raw statuses directly in orders:** rejected because the domain already has a normalized `paymentStatus`.

### 3) Make order completion idempotent at the service boundary
`OrderService.markOrderAsPaid(paymentId)` should tolerate repeated calls for the same order and avoid duplicate notifications.

**Rationale:** Bold may retry webhooks, and delivery is not guaranteed exactly once. The service layer is the right place to guard against duplicate side effects.

**Alternatives considered:**
- **Rely only on HTTP deduplication:** rejected because retries can happen after a successful delivery, and transport-level dedupe is not enough.
- **Persist webhook event IDs only:** attractive if Bold guarantees a stable event identifier, but the current implementation already has a stable `paymentId` correlation key.

### 4) Keep payment-to-order correlation on `paymentId`
Use the existing `paymentId` field on the order as the correlation key for the webhook lookup.

**Rationale:** The repository already supports lookup by `paymentId`, so this avoids adding a new persistence model.

**Alternatives considered:**
- **Introduce a new payment table or webhook event table:** useful for auditability, but unnecessary for the MVP webhook path.
- **Resolve by order metadata in the payload:** more brittle and dependent on Bold payload shape.

## Risks / Trade-offs

- **Webhook signature header mismatch** → Document and isolate the header parsing in the HTTP entrypoint so it can be adjusted without touching domain logic.
- **Order not yet linked to a payment ID** → Ensure the payment creation flow persists the `paymentId` before Bold can call back.
- **Duplicate notifications on repeated approved webhooks** → Guard in `OrderService` so reprocessing an already paid order is a no-op.
- **Unknown Bold status values** → Treat unknown or non-final statuses as ignored rather than failing the webhook, to avoid retry storms.
- **No audit trail for webhook deliveries** → Acceptable for the first iteration; add event logging later if reconciliation becomes necessary.

## Migration Plan

1. Add the webhook entrypoint and wire it to `BoldClient` and `OrderService`.
2. Update the payment-link creation flow so the Bold `callback_url` points to the new endpoint.
3. Ensure `paymentId` is stored with the order before webhook delivery can happen.
4. Add unit tests for signature validation, approved payment handling, ignored statuses, and idempotency.
5. Deploy behind the existing app environment and verify with Bold sandbox webhooks.

Rollback strategy:
- Disable the webhook route or remove its registration.
- Leave existing payment-link creation intact if needed, but avoid advertising the callback until the endpoint is active.

## Open Questions

- Which exact Bold header name carries the webhook signature in this integration?
- Does Bold send a stable webhook event identifier that would be useful for stronger deduplication?
- Where should the webhook runtime live in the long term: the current app process or a dedicated HTTP service?
