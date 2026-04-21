# Bot On/Off Control

## Why

The bot currently has no way to be paused manually. If an admin needs to halt customer conversations for maintenance, stock updates, or an operational emergency, the only option is to stop the process entirely. A simple admin-controlled on/off switch would let operators pause the chat flow while keeping the rest of the system (payments, webhooks, notifications) alive.

## What Changes

- Add a `bot-control` module with a toggleable global state persisted in the database.
- Add `@admin bot`, `@admin bot on`, and `@admin bot off` commands to the admin command suite.
- Guard the chat controllers so that, when the bot is disabled, non-admin users receive no response and the LLM/orders flow is skipped entirely.
- Preserve the existing `BusinessHoursGuard` behavior; the bot-control guard is evaluated before it.

## Capabilities

### New Capabilities

- `bot-control`: global manual pause/resume for the chat flow, persisted across restarts.

### Modified Capabilities

- `admin-commands`: extended with the `bot` subcommand set.
- `chat-orchestration`: the chat controllers now check the bot-control state before proceeding.

## Impact

- New module under `src/modules/bot-control/` with domain, application, infrastructure, message formatter, and an admin sub-handler.
- Updates to `MyChatController` and `ProdWhatsAppController` to inject and check the new guard.
- Updates to `AdminCommandService` to route `@admin bot` commands.
- New database migration `003_bot_control_schema.sql` and `order_bot_control` schema.
- Tests for the guard, the service, the repository, and the admin command routing.
