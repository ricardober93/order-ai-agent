## Context

The repository already contains a `BusinessHoursError`, a sales-oriented mindset, and the core commerce modules (`catalog`, `orders`, `payments`, `notifications`, `customers`). What is missing is a dedicated scheduling capability that decides when the bot is allowed to sell and how it should respond when the business is closed.

This change is cross-cutting because schedule checks affect chat entrypoints, order creation, payment initiation, and the wording of customer responses. It also needs a durable schedule source so the bot can behave consistently across restarts.

## Goals / Non-Goals

**Goals:**
- Represent weekly business hours as a first-class concept.
- Determine whether the business is open for a given timestamp and timezone.
- Compute the next open time when the business is closed.
- Block or defer sales flows outside configured hours.
- Keep the schedule logic testable and isolated from chat-channel specifics.

**Non-Goals:**
- Multi-branch schedule management.
- Holiday calendars or special-date overrides in the first version.
- Per-service schedules for delivery versus pickup.
- A web admin UI for editing schedules.

## Decisions

1. **Use a domain value object for the weekly schedule**
   - The schedule should be modeled as a pure domain object so open/closed logic can be unit tested without infrastructure.
   - Alternatives considered:
     - Putting the logic directly in controllers: faster initially, but hard to reuse and test.
     - Persisting raw JSON only: flexible, but too weak for validation and calculations.

2. **Store one schedule per business with an explicit timezone**
   - The system should evaluate hours in the business timezone, not in the server timezone.
   - Alternatives considered:
     - Server timezone only: simpler, but fragile in deployment and travel scenarios.
     - Per-user timezone: does not match operational reality for a single business schedule.

3. **Enforce hours through a shared application service plus a guard**
   - A service should expose `isOpen`, `getNextOpenTime`, and `assertBusinessOpen`.
   - A middleware/guard should stop sales flows early and return a helpful closed-state response.
   - Alternatives considered:
     - Inline checks in each use case: duplicated logic and inconsistent behavior.
     - Only checking in the mindset: insufficient, because non-chat entrypoints also need protection.

4. **Reuse `BusinessHoursError` as the canonical closed-state signal**
   - This keeps the response path consistent across chat, controller, and service layers.
   - The error should carry the next open time when it is known.
   - Alternatives considered:
     - Returning booleans only: too weak for user-facing feedback.
     - Introducing a new error type: unnecessary because the shared domain already has the right primitive.

5. **Keep schedule persistence simple for MVP**
   - Store one weekly schedule document/row per business, plus timezone and enabled/disabled state.
   - Alternatives considered:
     - More normalized day-by-day tables: more rigid and heavier than needed for v1.
     - Hard-coded defaults in configuration: not enough for a real operating business.

## Risks / Trade-offs

- [Timezone drift or misconfiguration] → Validate the stored timezone and default to a known safe timezone in development.
- [Sales flow gets blocked too aggressively] → Make the guard explicit and return a clear closed-state message with the next opening time.
- [Edge cases around midnight or overlapping days] → Add focused unit tests for boundary timestamps and schedule transitions.
- [Schedule changes without operational visibility] → Emit domain events or logs when the schedule is updated.

## Migration Plan

- Ship the scheduling module with a backward-compatible default schedule behavior so current conversations do not fail before configuration exists.
- Wire closed-state checks into the bot entrypoints first, then expand enforcement to additional sales paths if needed.
- Add the schedule persistence schema and seed a default record for each business during rollout.
- Roll back by disabling the guard and leaving the persisted schedule untouched if the new enforcement causes regressions.

## Open Questions

- Should the default behavior be "open all day" until a business configures hours, or should the system default to closed?
- Should closed-state messages be sent only for sales actions, or also for catalog browsing and general help?
- Do we need a future hook for holiday overrides, or will weekly hours be enough for the next release?
