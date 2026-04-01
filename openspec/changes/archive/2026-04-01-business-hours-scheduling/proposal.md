## Why

The bot can already sell products, but it still lacks a first-class business-hours layer. Without it, the system may accept orders when the store is closed, give inconsistent replies about availability, or route users into payment flows that should have been deferred.

## What Changes

- Add a `scheduling` module to represent weekly business hours per business.
- Add open/closed checks that can be used by chat, mindset, and order flow entrypoints.
- Add next-open-time calculation for closed periods.
- Add a consistent business-hours error path for customer-facing responses.
- Add persistence for schedule configuration and timezone.
- Add a blocking middleware/guard so sales flows stop early when the business is closed.
- **BREAKING**: customer-facing flows will now be prevented from creating or confirming orders outside configured hours.

## Capabilities

### New Capabilities
- `business-hours`: weekly opening hours, timezone handling, open/closed checks, and next-open-time calculation for the WhatsApp sales flow.

### Modified Capabilities
- None

## Impact

- New module under `src/modules/scheduling/` with domain, application, infrastructure, and middleware layers.
- Updates to chat orchestration and mindset flow so the bot can answer with a closed-state message instead of proceeding into sales.
- Reuse of `BusinessHoursError` from shared domain errors for consistent failure handling.
- Database support for schedule configuration and timezone persistence.
- Tests for schedule evaluation, edge cases around midnight/day boundaries, and enforcement in customer-facing entrypoints.
