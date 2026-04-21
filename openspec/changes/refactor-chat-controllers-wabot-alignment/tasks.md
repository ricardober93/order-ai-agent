## Implementation Tasks

### Create `ChatEntrypoint` module

- [ ] Create `src/modules/chat-entrypoint/application/ChatEntrypoint.ts` with the unified orchestration:
  - `adminCommandService.handle(text, senderId)`
  - `botControlGuard.assertEnabled()`
  - `customerService.resolveOrCreateFromSender(senderId)`
  - `businessHoursGuard.assertCanSell()`
  - `chatBot.sendMessage(context.message, reply)`
- [ ] Create `src/modules/chat-entrypoint/index.ts` exporting `ChatEntrypoint`.
- [ ] Create `src/modules/chat-entrypoint/application/ChatEntrypoint.unit.test.ts` testing all guard ordering, admin bypass, silence when disabled, hours message when closed, and LLM passthrough when open.

### Thin controllers

- [ ] Rewrite `src/controllers/MyChatController.ts` as thin bridge (only `@cmd` + `ChatEntrypoint.handle`).
- [ ] Rewrite `src/controllers/ProdWhatsAppController.ts` as thin bridge (only `@whatsApp` + `ChatEntrypoint.handle`).
- [ ] Delete `src/controllers/MyWhatsappChatController.ts`.

### DI alignment in `run.ts`

- [ ] Add `container.registerType(MetricRepository, MetricRepository)`.
- [ ] Add `container.registerType(MetricsCollector, MetricsCollector)`.
- [ ] Remove manual `new MetricRepository(pool)`.
- [ ] Remove manual `new MetricsCollector(metricRepository)`.
- [ ] Let `container.resolve(MetricsCollector)` or constructor injection provide `MetricsCollector` to `BoldWebhookService`.
- [ ] Verify `BotControlService`, `BotControlGuard`, `BotAdminHandler` auto-resolve via `@singleton()` without manual `new`.

### Tests migration

- [ ] Create `src/controllers/MyChatController.unit.test.ts` — test thin bridge behavior (controller delegates to entrypoint).
- [ ] Create `src/controllers/ProdWhatsAppController.unit.test.ts` — test thin bridge behavior.
- [ ] Delete any dead controller tests referencing `MyWhatsappChatController`.
- [ ] Run `npm run test:unit` and fix any regressions.

### Verification

- [ ] Run `npm run tsc` and ensure zero type errors.
- [ ] Run `npm run test:unit` and confirm all pass.
- [ ] Update `tasks.md` to mark all tasks complete.
