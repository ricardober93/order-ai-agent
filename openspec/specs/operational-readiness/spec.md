# operational-readiness Specification

## Purpose
Document the operator-facing startup guide, runtime environment contract, verification sequence, and Bold setup notes for the MVP.
## Requirements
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

#### Scenario: A developer needs the Bold payment configuration
- **WHEN** the developer prepares the Bold integration
- **THEN** the documentation MUST explain which variables come from Bold, which are set by the deployment, and which are only optional overrides

#### Scenario: A developer obtains Bold credentials
- **WHEN** the developer follows the setup guide for Bold
- **THEN** the documentation MUST point to the Bold dashboard or activation flow as the source of `BOLD_API_KEY` and `BOLD_SECRET_KEY`

#### Scenario: A developer configures the Bold webhook
- **WHEN** the developer enables Bold webhooks
- **THEN** the documentation MUST explain the default signature header, the optional override header variable, and how the callback URL is chosen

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

### Requirement: The repository explains how to obtain Bold integration variables
The system MUST provide a short guide that tells the operator where to obtain each Bold-related variable and which ones are controlled internally.

#### Scenario: A new operator sets up Bold for the first time
- **WHEN** the operator needs to configure Bold payments
- **THEN** the guide MUST distinguish provider credentials, webhook verification settings, and application-owned callback URLs

#### Scenario: The operator does not have a callback URL yet
- **WHEN** the operator has not set `BOLD_CALLBACK_URL`
- **THEN** the guide MUST explain that `PUBLIC_BASE_URL` can serve as the fallback source for the callback URL

#### Scenario: The operator needs the webhook signature header name
- **WHEN** the operator configures the Bold webhook receiver
- **THEN** the guide MUST state the default signature header and how `BOLD_WEBHOOK_SIGNATURE_HEADER` changes it
