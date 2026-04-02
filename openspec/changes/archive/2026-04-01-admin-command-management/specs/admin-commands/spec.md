## ADDED Requirements

### Requirement: Admin commands are routed separately from sales flow
The system MUST detect messages that start with `@admin` and route them to the admin command layer instead of the sales mindset.

#### Scenario: Admin prefix is recognized
- **WHEN** a message begins with `@admin`
- **THEN** the system MUST process it as an admin command

#### Scenario: Normal customer message is not rerouted
- **WHEN** a message does not use the admin prefix
- **THEN** the system MUST continue through the regular sales flow

### Requirement: Admin command execution is restricted
The system MUST allow admin commands only from approved admin phone numbers loaded from `ADMIN_PHONE_NUMBERS`.

#### Scenario: Approved admin executes command
- **WHEN** a message is sent from an approved admin phone number
- **THEN** the system MUST allow the command to execute

#### Scenario: Unauthorized sender is rejected
- **WHEN** a message is sent from a non-admin phone number
- **THEN** the system MUST reject the command and return an unauthorized response

### Requirement: Admin phone numbers are configured through environment
The system MUST load the admin allow-list from the `ADMIN_PHONE_NUMBERS` environment variable.

#### Scenario: Multiple numbers are configured
- **WHEN** `ADMIN_PHONE_NUMBERS` contains a comma-separated list of phone numbers
- **THEN** the system MUST treat each normalized number as an allowed admin identity

#### Scenario: No admin numbers are configured
- **WHEN** `ADMIN_PHONE_NUMBERS` is empty or missing
- **THEN** the system MUST disable admin command execution until at least one number is configured

### Requirement: Admin help is available
The system MUST provide a help command that lists the supported admin commands.

#### Scenario: Admin requests help
- **WHEN** an approved admin sends the help command
- **THEN** the system MUST return a readable list of available admin actions

### Requirement: Product management commands are supported
The system MUST support admin commands for product listing and basic product maintenance.

#### Scenario: Admin lists products
- **WHEN** an approved admin requests the product list
- **THEN** the system MUST return a readable summary of available products

#### Scenario: Admin updates a product attribute
- **WHEN** an approved admin submits a valid product update command
- **THEN** the system MUST apply the change using the catalog service and confirm success

### Requirement: Order management commands are supported
The system MUST support admin commands for inspecting and updating order state.

#### Scenario: Admin lists orders
- **WHEN** an approved admin requests orders
- **THEN** the system MUST return a readable summary of matching orders

#### Scenario: Admin updates order status
- **WHEN** an approved admin submits a valid order status command
- **THEN** the system MUST update the order through the order service and confirm success

### Requirement: Invalid commands are handled safely
The system MUST handle invalid or unsupported admin commands without affecting customer flows.

#### Scenario: Unknown command is received
- **WHEN** an admin sends an unsupported command
- **THEN** the system MUST return a helpful error and available guidance

#### Scenario: Parser fails to understand input
- **WHEN** the admin command text cannot be parsed
- **THEN** the system MUST respond with a validation error and not perform any mutation
