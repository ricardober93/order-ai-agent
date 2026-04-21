## Implementation Tasks

### Module scaffolding & persistence

- [x] Create `src/modules/bot-control/domain/BotControlConfig.ts` entity with `enabled`, `updatedBy`, `updatedAt`.
- [x] Create `src/modules/bot-control/infrastructure/BotControlRepository.ts` using `PgCrudRepository`, schema `order_bot_control`, `_type='bot_control'`, `key='current'`.
- [x] Create migration `migrations/003_bot_control_schema.sql` for `order_bot_control.data`.
- [x] Create `src/modules/bot-control/application/BotControlService.ts` with `getStatus()`, `enable()`, `disable()`.
- [x] Create `src/modules/bot-control/application/BotControlGuard.ts` with `assertEnabled()` (silent return on disabled).
- [x] Create `src/modules/bot-control/application/BotAdminHandler.ts` to parse `@admin bot` args.
- [x] Create `src/modules/bot-control/application/BotControlMessageFormatter.ts` for status/on/off replies.
- [x] Create `src/modules/bot-control/index.ts` exports.

### Wiring into existing flow

- [x] Update `AdminCommandService` to route `case 'bot'` to `BotAdminHandler`.
- [x] Inject `BotControlGuard` into `MyChatController` and invoke `assertEnabled()` after admin commands, before customer resolution.
- [x] Inject `BotControlGuard` into `ProdWhatsAppController` at the same position.
- [x] Update `src/run.ts` to import/register the new module.

### Tests

- [x] Unit test `BotControlGuard`: enabled passes, disabled blocks.
- [x] Unit test `BotControlService`: default enabled, toggle persists `updatedBy`/`updatedAt`.
- [x] Unit test `BotAdminHandler`: `on`, `off`, status, unknown subcommand.
- [x] Unit test `AdminCommandService`: `bot` routing works and non-admin is rejected.
- [x] Unit test `MyChatController`: disabled bot skips reply for regular user; admin command still works.
- [x] Unit test `ProdWhatsAppController`: same behavior as `MyChatController`.
