## ADDED Requirements

### Requirement: The system delivers operational notifications through a real transport adapter
The system MUST send customer and admin notifications through a configurable transport adapter instead of a console-only stub.

#### Scenario: A new order is created
- **WHEN** the sales flow creates a new order
- **THEN** the system MUST deliver the admin notification through the configured transport

#### Scenario: A payment link is generated
- **WHEN** the payment service creates a Bold link
- **THEN** the system MUST deliver the customer notification through the configured transport

#### Scenario: A payment is approved or expires
- **WHEN** Bold confirms a payment or marks it expired
- **THEN** the system MUST deliver the corresponding customer/admin notification through the configured transport

### Requirement: The WhatsApp channel validates its bootstrap configuration before starting
The system MUST fail fast when the WhatsApp channel is selected but the required runtime configuration is missing.

#### Scenario: WhatsApp mode is selected without a business number
- **WHEN** `BOT_CHANNEL=whatsapp` and the business number is missing
- **THEN** the application MUST stop at startup with a clear configuration error

#### Scenario: The channel is configured correctly
- **WHEN** `BOT_CHANNEL=whatsapp` and the required WhatsApp configuration is present
- **THEN** the application MUST start the WhatsApp controller path normally

