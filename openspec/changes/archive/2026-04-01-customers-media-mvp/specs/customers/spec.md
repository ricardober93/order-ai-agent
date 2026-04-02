## ADDED Requirements

### Requirement: Customer identity is resolved from WhatsApp sender data
The system MUST normalize the inbound WhatsApp sender identifier and use it to find an existing customer record or create a new one when none exists.

#### Scenario: Existing customer sends a new message
- **WHEN** an inbound message arrives with a sender identifier that matches an existing customer
- **THEN** the system MUST return the existing customer record

#### Scenario: First-time customer sends a new message
- **WHEN** an inbound message arrives with a normalized sender identifier that does not exist yet
- **THEN** the system MUST create a new customer record for that phone number

### Requirement: Customer profile stores default contact and delivery details
The system MUST allow a customer profile to store a display name and a default delivery address.

#### Scenario: Customer updates their name
- **WHEN** the system receives a valid name update for a customer
- **THEN** the customer record MUST persist the new display name

#### Scenario: Customer updates their default address
- **WHEN** the system receives a valid delivery address update for a customer
- **THEN** the customer record MUST persist the new default address

### Requirement: Customer profile can be cleared safely
The system MUST allow the default delivery address to be removed without deleting the customer record.

#### Scenario: Customer clears their saved address
- **WHEN** the system receives a request to remove the default address
- **THEN** the customer record MUST remain intact and the address MUST be cleared

### Requirement: Customer context is available to the sales flow
The system MUST provide a compact customer context object that can be used by chat and order flows without querying the repository directly.

#### Scenario: Chat flow requests customer context
- **WHEN** the sales flow needs customer identity details
- **THEN** the system MUST return the customer id, phone number, display name, and default address when available

#### Scenario: Customer context is requested repeatedly
- **WHEN** the same sender is resolved multiple times
- **THEN** the system MUST return the same customer record without creating duplicates

### Requirement: Customer operations reject invalid input
The system MUST reject invalid customer identifiers or malformed phone data instead of creating unsafe records.

#### Scenario: Sender identifier cannot be normalized
- **WHEN** the sender identifier cannot be normalized into a valid WhatsApp phone number
- **THEN** the system MUST fail the customer resolution request with a validation error

#### Scenario: Customer update references a missing record
- **WHEN** an update is requested for a customer that does not exist
- **THEN** the system MUST return a not found error
