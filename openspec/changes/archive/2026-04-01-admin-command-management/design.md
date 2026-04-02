## Context

The repository already has catalog, orders, payments, notifications, and scheduling. What is missing is a lightweight operator interface for business staff to make controlled changes from the same WhatsApp channel.

This change is cross-cutting because admin commands must bypass the sales mindset, enforce authorization, and call existing catalog/order services without duplicating business rules.

## Goals / Non-Goals

**Goals:**
- Route messages that start with `@admin` to a dedicated command layer.
- Restrict command execution to approved admin phone numbers loaded from `ADMIN_PHONE_NUMBERS`.
- Support common operational actions for products and orders.
- Keep responses short and readable in WhatsApp.
- Reuse existing domain and application services instead of creating parallel business logic.

**Non-Goals:**
- Web admin dashboards.
- Role management UI.
- Fine-grained multi-user RBAC in the first version.
- Product image upload and media storage.

## Decisions

1. **Use a command router instead of free-form admin prompts**
   - A router makes admin actions deterministic, testable, and easy to extend.
   - Alternatives considered:
     - Free-form AI interpretation: flexible, but risky for operational commands.
     - Separate chatbot persona: harder to keep secure and predictable.

2. **Authorize by configured admin phone number first**
   - The first release should use explicit allowed numbers from environment/configuration via `ADMIN_PHONE_NUMBERS`.
   - Alternatives considered:
     - Password-style admin code in chat: clunky and weaker operationally.
     - Full role system: more powerful, but unnecessary for v1.

3. **Reuse catalog/order services for mutations**
   - Admin commands should call existing services to preserve validation and business rules.
   - Alternatives considered:
     - Direct repository writes: faster to build, but bypasses domain invariants.
     - Duplicating logic in the admin module: harder to maintain and test.

4. **Keep image-related admin flows out of this module**
   - Product image handling belongs in `media`, so `admin` should only reference image URLs or product metadata already stored elsewhere.
   - Alternatives considered:
     - Bundling image upload here: broadens scope and mixes concerns.

5. **Require a literal `@admin` prefix to activate admin functions**
   - The prefix makes the routing rule explicit and avoids accidental admin execution from normal conversation.
   - Alternatives considered:
     - Keyword detection without a prefix: too ambiguous.
     - Hidden command format: harder for operators to remember.

6. **Return structured WhatsApp-friendly text**
   - Command results should be concise, short, and easy to act on from a phone.
   - Alternatives considered:
     - Rich menus/cards: not universally available and slower to implement.

## Risks / Trade-offs

- [Unauthorized command execution] → Use explicit `ADMIN_PHONE_NUMBERS` allow-list validation before routing any admin command.
- [Command parser grows complex] → Start with a small grammar and add subcommands only when the workflow justifies it.
- [Operational commands bypass business rules] → Delegate all writes to existing application services.
- [Admin output becomes noisy on WhatsApp] → Keep help and listing responses paginated and compact.

## Migration Plan

- Introduce the admin router behind the existing chat bootstrap without changing customer flows.
- Parse `ADMIN_PHONE_NUMBERS` at startup so multiple admins can be configured without code changes.
- Start with read-only commands and safe mutations, then expand to broader operational actions as needed.
- Keep the existing sales flow intact for non-admin users.
- Roll back by disabling the `@admin` routing path without affecting catalog, orders, or payments.

## Open Questions

- Which commands are required in v1: read-only status, product updates, or full product CRUD?
- Should admin commands be usable from both `cmd` and WhatsApp channels, or only from WhatsApp?
