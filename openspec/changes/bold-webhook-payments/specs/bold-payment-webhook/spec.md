## ADDED Requirements

### Requirement: Bold webhook confirms paid orders
The system MUST expose a webhook endpoint for Bold payments that validates the incoming signature, parses the payload, and marks the matching order as paid when the payload represents a successful payment.

#### Scenario: Approved payment updates the order
- **WHEN** Bold sends a webhook with a valid signature and a successful payment status
- **THEN** the system MUST find the order by `paymentId`
- **THEN** the system MUST transition the order to `paid`
- **THEN** the system MUST set the order payment status to `completed`
- **THEN** the system MUST notify the admin of the new paid order

#### Scenario: Invalid signature is rejected
- **WHEN** Bold sends a webhook with an invalid signature
- **THEN** the system MUST reject the request without updating any order
- **THEN** the system MUST return an unauthorized response

### Requirement: Bold webhook is idempotent and tolerates non-final statuses
The system MUST handle repeated webhook deliveries safely and MUST ignore non-final payment statuses without changing the order state.

#### Scenario: Duplicate approved webhook does not duplicate side effects
- **WHEN** the same approved webhook is received more than once
- **THEN** the system MUST leave the order in `paid`
- **THEN** the system MUST avoid duplicate payment completion side effects

#### Scenario: Pending payment webhook is ignored
- **WHEN** Bold sends a webhook with a valid signature and a non-final payment status
- **THEN** the system MUST not change the order state
- **THEN** the system MUST return a success response so Bold can stop retrying
