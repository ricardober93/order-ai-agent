# Refactor Chat Controllers: Align with Wabot Framework Principles

## Why

The current controller architecture deviates from the `@wabot-dev/framework` design philosophy in three critical ways:

1. **Thick controllers**: `MyChatController` and `ProdWhatsAppController` embed business orchestration that should live in mindset modules or shared entry logic.
2. **Dead code**: `MyWhatsappChatController` is completely unused but remains in the codebase.
3. **Manual wiring in `run.ts`**: Services that the framework could resolve via DI (`MetricRepository`, `MetricsCollector`) are manually instantiated, bypassing the container's `@injectable()` / `@singleton()` mechanisms.

This alignment is necessary so that future features (bot-control, scheduling, metrics) can leverage standard Wabot patterns instead of accumulating ad-hoc workarounds.

## What Changes

- Introduce a unified chat entry abstraction (`ChatEntrypoint`) that handles admin commands, bot-control guard, business-hours guard, and customer resolution in a single, testable, composable chain.
- Remove the dead `MyWhatsappChatController` file.
- Reduce `MyChatController` and `ProdWhatsAppController` to thin bridges: channel detection → entrypoint delegation → reply.
- Register missing DI types in `run.ts` (`MetricRepository`, `MetricsCollector`, `BotControlService`, `BotControlGuard`) so the framework resolves them instead of manual `new`.
- Update all unit tests to assert the new thin-controller shape.

## Capabilities

### Modified Capabilities

- `chat-orchestration`: controllers become thin bridges; business orchestration moves to `ChatEntrypoint`.
- `dependency-injection`: full use of `@singleton()` / `@injectable()` for `MetricRepository`, `MetricsCollector`, and `BotControl` types.
- `dead-code-removal`: `MyWhatsappChatController` removed.

## Impact

- `src/controllers/MyChatController.ts` — reduced to bridge only.
- `src/controllers/ProdWhatsAppController.ts` — reduced to bridge only.
- `src/controllers/MyWhatsappChatController.ts` — deleted.
- `src/modules/chat-entrypoint/` — new module with `ChatEntrypoint`, `ChatEntrypoint.unit.test.ts`.
- `src/run.ts` — DI registrations updated; manual instantiation removed where the container can resolve.
- All existing controller tests updated or migrated to entrypoint tests.
