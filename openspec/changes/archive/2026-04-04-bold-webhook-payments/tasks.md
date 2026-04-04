## 1. Webhook Contract

- [x] 1.1 Define the Bold webhook payload and status mapping types
- [x] 1.2 Add a pure helper to classify Bold payment statuses as approved, pending, failed, or ignored
- [x] 1.3 Add unit tests for status mapping and payload validation

## 2. Webhook Processing

- [x] 2.1 Implement a Bold webhook application service that validates signatures and routes events
- [x] 2.2 Add idempotent handling for repeated approved webhooks
- [x] 2.3 Add handling for non-final or failed payment statuses without mutating the order
- [x] 2.4 Add unit tests for valid, invalid, duplicate, and non-final webhook flows

## 3. Order Integration

- [x] 3.1 Make order completion safe to call more than once for the same payment
- [x] 3.2 Ensure the payment creation flow persists or reuses the order `paymentId`
- [x] 3.3 Verify the order notification side effect only fires for the first successful payment transition

## 4. HTTP Entry Point

- [x] 4.1 Add a dedicated HTTP webhook endpoint for Bold
- [x] 4.2 Read the raw request body and validate the Bold signature header
- [x] 4.3 Map HTTP responses to unauthorized, validation, not found, and success outcomes
- [x] 4.4 Wire the endpoint into the runtime configuration and document the callback URL expectation

## 5. Verification

- [x] 5.1 Add end-to-end focused tests or integration-style tests for the approved payment flow
- [x] 5.2 Run the relevant test suite and fix any regressions introduced by the webhook flow
