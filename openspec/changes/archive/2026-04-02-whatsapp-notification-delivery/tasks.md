# Tasks: WhatsApp Notification Delivery

## 1. Transport Boundary

- [x] 1.1 Replace the console-only notification sender with a real transport adapter interface.
- [x] 1.2 Inject the transport into `NotificationService` instead of constructing it internally.
- [x] 1.3 Add tests that verify notification dispatch for order, payment link, payment approval, and expiration flows.

## 2. Channel Bootstrap

- [x] 2.1 Validate WhatsApp-specific startup requirements before registering the channel controller.
- [x] 2.2 Add tests for the `BOT_CHANNEL=whatsapp` startup path and its failure mode when config is missing.
- [x] 2.3 Keep the `cmd` path behavior unchanged and covered by tests.

## 3. Operational Handoff

- [x] 3.1 Document the notification transport requirement in the root README if needed.
- [x] 3.2 Review the change for any remaining console-based or stubbed delivery paths.
