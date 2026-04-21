## ADDED Requirements

### Requirement: Bot control state is persisted

The system MUST store a single bot-control configuration document that records whether the bot chat flow is enabled or disabled.

#### Scenario: Default state when no configuration exists

- **WHEN** the system checks the bot-control state and no configuration has been saved
- **THEN** it MUST treat the bot as **enabled**

#### Scenario: Configuration is saved after a toggle

- **WHEN** an admin enables or disables the bot
- **THEN** the system MUST persist the new state together with the admin identifier and the timestamp

### Requirement: Global chat flow can be paused by admin

The system MUST allow an authorized admin to disable the chat flow globally via an admin command.

#### Scenario: Admin disables the bot

- **WHEN** an authorized admin sends `@admin bot off`
- **THEN** the system MUST persist the disabled state
- **AND** it MUST confirm the action to the admin

#### Scenario: Admin enables the bot

- **WHEN** an authorized admin sends `@admin bot on`
- **THEN** the system MUST persist the enabled state
- **AND** it MUST confirm the action to the admin

#### Scenario: Non-admin cannot toggle

- **WHEN** a non-admin or unconfigured number sends a bot-control command
- **THEN** the system MUST reject the command

### Requirement: Disabled bot yields silence for non-admin users

When the bot is disabled, the system MUST not respond to regular user messages and MUST not enter the LLM/orders flow.

#### Scenario: User messages while bot is disabled

- **GIVEN** the bot is disabled
- **WHEN** a non-admin user sends any message
- **THEN** the system MUST NOT reply and MUST NOT invoke the LLM or business flow

#### Scenario: Admin commands still work while bot is disabled

- **GIVEN** the bot is disabled
- **WHEN** an authorized admin sends a command (including `@admin bot on`)
- **THEN** the system MUST process the admin command normally

### Requirement: Bot status can be queried

The system MUST allow an authorized admin to inspect the current bot-control state.

#### Scenario: Admin queries status

- **WHEN** an authorized admin sends `@admin bot`
- **THEN** the system MUST reply with the current state (enabled or disabled) and, when available, the last toggle time and operator

### Requirement: Guard ordering is predictable

The system MUST evaluate controls in a fixed order to prevent ambiguity between admin commands, manual pause, and business hours.

#### Scenario: Controller receives a message

- **GIVEN** any incoming chat message
- **THEN** the processing order MUST be:
  1. Admin commands (always allowed)
  2. Bot-control guard (silence if disabled)
  3. Customer resolution
  4. Business-hours guard
  5. LLM / sales flow
