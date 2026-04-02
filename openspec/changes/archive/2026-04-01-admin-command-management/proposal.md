## Why

The bot can sell and confirm orders, but there is still no operational command layer for the owner or staff to manage products and orders directly from WhatsApp. Without an admin module, day-to-day operations require manual database edits or ad hoc workarounds, which slows the business and increases the risk of inconsistency.

## What Changes

- Add an `admin` module for command-based operations inside WhatsApp.
- Add an `@admin` command router that only activates when the message starts with the `@admin` prefix.
- Add permission checks by phone number using `ADMIN_PHONE_NUMBERS` as a comma-separated allow-list.
- Add help, product, and order management commands for common operational tasks.
- Add consistent error handling for invalid commands and unauthorized access.
- Add command output formatting optimized for WhatsApp readability.
- **BREAKING**: admin operations will be handled through explicit command parsing instead of relying on informal free-form instructions.

## Capabilities

### New Capabilities
- `admin-commands`: prefix-based command routing, allow-list authorization, help output, product management, and order management from WhatsApp.

### Modified Capabilities
- None

## Impact

- New module under `src/modules/admin/` with router, command handlers, and admin-facing utilities.
- Updates to chat orchestration so admin messages bypass normal sales intent handling.
- Reuse of catalog and order services for product and order operations.
- Additional tests for command parsing, authorization, and response formatting.
