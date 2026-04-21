## Context

The repository has three controller files under `src/controllers/` but only two are active:

- `MyChatController.ts` — `cmd` channel entrypoint (active)
- `ProdWhatsAppController.ts` — `whatsapp` channel entrypoint (active)
- `MyWhatsappChatController.ts` — dead code (never loaded by `resolveControllers`)

Both active controllers duplicate the exact same orchestration:

```
1. adminCommandService.handle(text, senderId)  // bypass everything if @admin
2. botControlGuard.assertEnabled()             // silence if bot disabled
3. customerService.resolveOrCreateFromSender()   // upsert customer
4. businessHoursGuard.assertCanSell()          // reject if closed
5. myBot.sendMessage(context.message, ...)     // LLM takes over
```

This violates the Wabot skill rule: *"Keep controllers thin and push business logic into services or modules."* The correct Wabot pattern is:

- **Controller** = channel bridge (detects message, delegates, replies)
- **mindsetModule** = LLM tools (catalog, cart, payment)
- **Guard / helper** = pre-LLM policy checks (admin bypass, bot-on/off, hours)
- **Services** = domain operations (resolve customer, validate payments)

The DI container is also underutilized. `MetricRepository`, `MetricsCollector`, `BotControlService`, and `BotControlGuard` are instantiated manually in `run.ts` via `new` even though they carry `@singleton()` / `@injectable()`. This means `resolveControllers` can't benefit from automatic constructor injection.

## Goals / Non-Goals

**Goals:**
- Unify duplicated orchestration into a single `ChatEntrypoint` helper.
- Reduce `MyChatController` and `ProdWhatsAppController` to thin bridges.
- Delete `MyWhatsappChatController.ts` (dead code).
- Register missing DI types so the container resolves them automatically.
- Keep all existing behavior intact (admin commands bypass everything, disabled bot yields silence, closed hours return message).

**Non-Goals:**
- Rewriting the scheduling logic (just reuse `BusinessHoursGuard`).
- Changing how Bold webhook controllers work.
- Making `ChatEntrypoint` a framework `@middleware` or generic pipeline; it stays application-specific.
- Touching `SalesAssistantModule` (already a correct `mindsetModule`).

## Decisions

### 1. Extract `ChatEntrypoint` as the single orchestration helper

Instead of two controllers containing the same 7-step logic, extract it into an injectable class:

```
class ChatEntrypoint {
  constructor(
    private bot: ChatBot,
    private adminService: AdminCommandService,
    private guard: ChatPolicyGuard,  // <-- composed of botControl + businessHours
    private customerService: CustomerService,
  ) {}

  async handle(context: IReceivedMessage): Promise<void>
}
```

- Pros: DRY, single source of truth for entry policy ordering.
- Cons: Adds one more abstraction. Mitigated by keeping it a plain class, not a DSL.

### 2. Controllers become thin bridges

Both controllers reduce to:

```typescript
@chatController()
class MyChatController {
  constructor(
    @chatBot(MyMindset) private bot: ChatBot,
    private entrypoint: ChatEntrypoint,
  ) {}

  @cmd()
  async onMessage(ctx) {
    await this.entrypoint.handle(ctx)
  }
}
```

This matches the Wabot skill rule: *"Controller = entry point and reply bridge."*

### 3. Delete `MyWhatsappChatController.ts`

- Not referenced by `resolveControllers`.
- No tests reference it.
- Keeping it signals "might be used" and slows reasoning.

### 4. Register DI types in `run.ts`

Currently missing registrations for types that carry framework decorators:

```typescript
container.registerType(MetricRepository, MetricRepository)
container.registerType(MetricsCollector, MetricsCollector)
// BotControlService / BotControlGuard / BotAdminHandler auto-resolve via @singleton()
```

This also fixes the root cause of the `new MetricsCollector(...)` manual wiring hack we did earlier — the container will resolve the full chain.

### 5. Preserve guard ordering absolutely

The specification mandates:

1. Admin commands (always allowed)
2. Bot-control guard (silence if disabled)
3. Customer resolution
4. Business-hours guard
5. LLM / sales flow

This ordering is preserved exactly inside `ChatEntrypoint.handle()`.

## Risks / Trade-offs

- [Controllers become "too thin"] → The logic is still fully testable via `ChatEntrypoint` unit tests. Controllers only need integration assertions.
- [DI registration order] → `MetricRepository` depends on `Pool` (already registered). `MetricsCollector` depends on `MetricRepository`. Register in that order in `run.ts`.
- [Dead-tree import of `MyWhatsappChatController` in some hidden place] → Verified via grep: not imported anywhere.
- [Behavior drift] → All existing controller tests migrate to `ChatEntrypoint`; if tests pass and type-check passes, behavior is preserved.

## Migration Plan

1. Create `src/modules/chat-entrypoint/` with `ChatEntrypoint` + `ChatPolicyGuard`.
2. Rewrite `MyChatController` and `ProdWhatsAppController` as thin bridges.
3. Delete `MyWhatsappChatController.ts`.
4. Add missing `container.registerType(...)` in `run.ts`.
5. Migrate controller tests to `ChatEntrypoint.unit.test.ts`.
6. Type-check and run unit tests.

## Open Questions

- Should `ChatEntrypoint` have `@singleton()` or `@scoped(chat)`? A controller is reinstantiated per message by the framework, but `ChatEntrypoint` has no mutable request-bound state, so `@singleton()` is safe.
- Should the `fallback` message live in the controller or in `ChatEntrypoint`? The framework skill says personality lives in the mindset, so fallback should probably move to `MyMindset.context()`. For now, keep `fallback` inside `ChatEntrypoint` to avoid scope creep.
