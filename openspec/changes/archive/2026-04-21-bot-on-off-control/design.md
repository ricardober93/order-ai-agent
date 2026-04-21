## Context

The repository has a well-defined pattern for scheduling-based guards via `BusinessHoursGuard` and `ScheduleService`. What is missing is a manual, admin-driven bypass that stops all chat responses immediately and survives restarts. The `bot-control` capability applies the same guard pattern but to a binary switch instead of a time-based schedule.

This change is cross-cutting because it affects both chat entrypoints (`MyChatController`, `ProdWhatsAppController`), the admin command router (`AdminCommandService`), and the persistence layer.

## Goals / Non-Goals

**Goals:**

- Allow an authorized admin to globally enable or disable the chat flow.
- Persist the toggle state so it survives process restarts.
- Return a clear status when queried.
- Block the chat flow silently when disabled (no response to non-admin users).

**Non-Goals:**

- Rate-limiting or per-user blocking.
- A web UI for toggling.
- Pausing non-chat systems (payments, webhooks, notifications).
- Automated re-enablement after a timer.

## Decisions

1. **Use a dedicated `bot-control` module**
   - A separate module keeps the concern isolated and mirrors the `scheduling` module pattern.
   - Alternatives considered:
     - Inline flag in `MyChatController`: fastest, but hard to extend and test.
     - Reusing the `scheduling` schema: semantically wrong (horarios ≠ interruptor manual).

2. **Store one configuration document per business**
   - Use the same `JSONB`-per-row pattern as `scheduling`, with a known key (`current`) and `_type` (`bot_control`).
   - Alternatives considered:
     - Hard-coded env var: fast but not persistent across rolling restarts.
     - A boolean column on an existing table: couples to a different domain.

3. **Evaluate the guard after `@admin` commands but before customer resolution and business hours**
   - Admins must always be able to run commands even when the bot is paused.
   - Placing the guard after admin routing avoids locking admins out.
   - Placing it before `businessHoursGuard` means a manual pause takes precedence over automatic hours.

4. **When disabled, return silence**
   - The requirement is: "cuando está apagado, nadie hace nada."
   - This means the controller returns early without sending any reply.
   - Alternatives considered:
     - Sending a "pausa" message: rejected because the requirement is total silence.

5. **Track the last operator in the persisted config**
   - Store `updatedBy` (admin phone) and `updatedAt` for operational visibility.
   - Minimal overhead, high debugging value.

## Risks / Trade-offs

- [Bot stays inadvertently disabled] → The `@admin bot` status command surfaces the current state. Admins should check it before assuming the bot is down.
- [Migration collision with existing schema numbering] → Use `003_bot_control_schema.sql`; verify no other migration already claims that number during implementation.
- [Concurrency on the single config row] → `findCurrent` + `update` inside a transaction is acceptable because admin toggles are rare.
- [Controllers diverge if only one is updated] → Both `MyChatController` and `ProdWhatsAppController` must add the guard check in the same position.

## Migration Plan

- Ship the module with a backward-compatible default: if no row exists, the bot is **enabled**.
- Wire the guard into both controllers immediately after the admin command bypass.
- Register the admin sub-handler in `AdminCommandService`.
- Roll back by removing the guard check from controllers and the command case from `AdminCommandService`.

## Open Questions

- Should we emit a domain event when the bot is toggled for audit logging?
- Should there be a startup log line showing the current bot-control state?
