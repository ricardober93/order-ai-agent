## ADDED Requirements

### Requirement: Duplicated chat orchestration is unified

The system MUST have a single source of truth for pre-LLM chat orchestration.

#### Scenario: Controllers delegate to shared entrypoint

- **GIVEN** `MyChatController` or `ProdWhatsAppController` receives a message
- **THEN** the controller MUST delegate orchestration to `ChatEntrypoint`
- **AND** the controller MUST NOT duplicate admin command checks, guard logic, or customer resolution

#### Scenario: ChatEntrypoint executes guard ordering

- **GIVEN** any incoming chat message
- **WHEN** `ChatEntrypoint.handle(context)` runs
- **THEN** the system MUST execute in this exact order:
  1. Admin command bypass (return reply if handled)
  2. Bot-control guard (silently return if disabled)
  3. Customer resolve/create
  4. Business-hours guard (reply "cerrado" if outside hours)
  5. LLM flow via `ChatBot.sendMessage`

### Requirement: Dead controller is removed

The system MUST not contain source files that are never loaded at runtime.

#### Scenario: MyWhatsappChatController does not exist

- **WHEN** listing controller files
- **THEN** `MyWhatsappChatController.ts` MUST NOT be present
- **AND** no import or registration references it

### Requirement: Controllers are thin bridges

The system MUST keep controllers as channel-specific bridges only.

#### Scenario: MyChatController has no orchestration logic

- **WHEN** reading `MyChatController.ts`
- **THEN** its `onMessage` MUST only call `this.entrypoint.handle(context)` and handle the `@chatBot` decorator

#### Scenario: ProdWhatsAppController has no orchestration logic

- **WHEN** reading `ProdWhatsAppController.ts`
- **THEN** its `onMessage` MUST only call `this.entrypoint.handle(context)` and handle the `@whatsApp` decorator

### Requirement: DI container resolves chat policy types

The system MUST register decorated types in the container so manual `new` is not required for singleton/injectable types.

#### Scenario: MetricRepository is registered

- **WHEN** `run.ts` bootstraps
- **THEN** it MUST call `container.registerType(MetricRepository, MetricRepository)` before types that depend on it

#### Scenario: MetricsCollector resolves via container

- **GIVEN** `MetricsCollector` is `@injectable()`
- **WHEN** any service requests it via constructor
- **THEN** the container MUST resolve it without manual `new MetricsCollector(...)`

#### Scenario: No manual new for BotControl types

- **GIVEN** `BotControlService`, `BotControlGuard`, and `BotAdminHandler` have framework decorators
- **WHEN** `run.ts` runs
- **THEN** it MUST NOT manually instantiate `BotControlService`, `BotControlGuard`, or `BotAdminHandler` unless the framework's DI is demonstrably unable to resolve them

### Requirement: Existing behavior is preserved

The system MUST maintain all existing user-facing flows after the refactor.

#### Scenario: Admin commands still bypass everything

- **GIVEN** the bot is disabled
- **WHEN** an admin sends `@admin bot on`
- **THEN** the system MUST process the command and reply normally

#### Scenario: Regular user is silenced when bot is off

- **GIVEN** the bot is disabled
- **WHEN** a non-admin sends any message
- **THEN** the system MUST NOT reply and MUST NOT invoke the LLM

#### Scenario: Regular user gets hours message when closed

- **GIVEN** the bot is enabled and outside business hours
- **WHEN** a non-admin sends any message
- **THEN** the system MUST reply with the closed-hours message

#### Scenario: Regular user reaches LLM during open hours

- **GIVEN** the bot is enabled and inside business hours
- **WHEN** a non-admin sends any message
- **THEN** the system MUST invoke `ChatBot.sendMessage` and relay the LLM reply
