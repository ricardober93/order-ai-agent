## ADDED Requirements

### Requirement: The repository defines which verification gates are required for each type of MVP change
The system MUST document a gate matrix that explains which tests are required for each class of change.

#### Scenario: A change touches only isolated domain logic
- **WHEN** a change only affects local domain behavior
- **THEN** the documented minimum MUST include typecheck and unit tests

#### Scenario: A change touches payments, webhooks, or persistence
- **WHEN** a change affects payments, webhooks, database repositories, or other runtime-sensitive paths
- **THEN** the documented minimum MUST include integration evidence in addition to typecheck and unit tests

### Requirement: Sensitive changes require Neon-backed integration evidence
The system MUST state that changes affecting sensitive runtime paths are not considered ready until their integration path is validated in an environment that can run the Neon suite.

#### Scenario: A payment or webhook change is prepared
- **WHEN** a change modifies payment creation, Bold webhook processing, or repository persistence
- **THEN** the repository MUST require Neon-backed integration evidence for the change to be considered complete

#### Scenario: The integration environment is unavailable
- **WHEN** `NEON_TEST_DATABASE_URL` is missing for a sensitive change
- **THEN** the documentation MUST make clear that the verification is incomplete and the change cannot be treated as fully validated

### Requirement: The verification gates remain accessible to operators and contributors
The system MUST keep the gate policy visible in the repository so contributors can understand the required evidence before opening or reviewing a change.

#### Scenario: A contributor opens the repository guide
- **WHEN** the contributor looks for release criteria
- **THEN** the guide MUST point to the verification gate policy and the commands used to satisfy it

