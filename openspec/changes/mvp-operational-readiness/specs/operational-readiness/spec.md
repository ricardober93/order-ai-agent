## ADDED Requirements

### Requirement: The repository provides a single operator guide for MVP startup
The system MUST provide a root-level guide that explains how to install dependencies, configure the environment, and start the MVP in its supported channels.

#### Scenario: A new operator opens the repository
- **WHEN** the operator looks for how to run the bot locally
- **THEN** the repository MUST present a root guide with the required startup steps and supported commands

#### Scenario: The operator chooses the local command channel
- **WHEN** the operator starts the bot in `cmd` mode
- **THEN** the guide MUST explain the expected startup path and the default channel behavior

#### Scenario: The operator chooses WhatsApp mode
- **WHEN** the operator starts the bot with `BOT_CHANNEL=whatsapp`
- **THEN** the guide MUST explain the additional WhatsApp-specific requirement

### Requirement: The repository documents its runtime environment contract
The system MUST document the environment variables required to boot the runtime and the variables that only apply to certain features or test scenarios.

#### Scenario: A developer copies the example environment file
- **WHEN** the developer uses the example environment file as a starting point
- **THEN** the file MUST include the variables that are required for core runtime, WhatsApp, integration tests, payments, admin routing, and media storage

#### Scenario: A variable has a fallback or conditional requirement
- **WHEN** a runtime variable has a default value or is only needed in a specific mode
- **THEN** the documentation MUST say so explicitly

#### Scenario: Integration tests are being prepared
- **WHEN** the developer wants to run Neon-backed integration tests
- **THEN** the documentation MUST state that `NEON_TEST_DATABASE_URL` is required

### Requirement: The repository documents the MVP verification sequence
The system MUST document the minimum verification sequence used to decide whether the MVP is healthy enough to continue or release work.

#### Scenario: A developer validates the build
- **WHEN** the developer checks the repository before a change is merged
- **THEN** the documentation MUST list the relevant verification commands for typecheck, unit tests, and integration tests

#### Scenario: A developer performs a manual smoke test
- **WHEN** the developer wants to validate the end-to-end sales flow
- **THEN** the documentation MUST describe the path from catalog to cart, order, Bold payment link, webhook confirmation, and paid order

