## ADDED Requirements

### Requirement: Payment confirmation advances order state from awaiting_deposit

When a payment is confirmed (via manual validation or Bold webhook) and the order is in `awaiting_deposit` state, the system SHALL advance the order to the appropriate next state based on the payment amount.

#### Scenario: Manual payment validation with deposit amount (50%)
- **WHEN** admin validates a manual payment via `@admin order <id> validate-payment`
- **AND** the order is in `awaiting_deposit` state
- **AND** the payment amount is less than the order total (e.g., deposit = 50%)
- **THEN** the order MUST transition to `pending_payment` state via `markDepositAsPaid()`
- **AND** `notifyPaymentValidated` MUST be sent to the customer with message about anticipo validado

#### Scenario: Manual payment validation with full amount (100%)
- **WHEN** admin validates a manual payment via `@admin order <id> validate-payment`
- **AND** the order is in `awaiting_deposit` state
- **AND** the payment amount is greater than or equal to the order total
- **THEN** the order MUST transition to `pending_payment` via `markDepositAsPaid()`
- **AND** then transition to `paid` via `markAsPaid()`
- **AND** `notifyPaymentValidated` MUST be sent to the customer
- **AND** `notifyNewPaidOrder` MUST be sent to the admin

#### Scenario: Bold webhook payment with full amount
- **WHEN** Bold sends webhook with `status: SALE_APPROVED`
- **AND** the order is in `awaiting_deposit` state
- **THEN** the order MUST transition to `pending_payment` via `markDepositAsPaid()`
- **AND** then transition to `paid` via `markAsPaid()`
- **AND** `notifyNewPaidOrder` MUST be sent to the admin

#### Scenario: Payment validation when order is already in pending_payment
- **WHEN** admin validates a manual payment
- **AND** the order is in `pending_payment` state
- **THEN** the order MUST transition to `paid` via `markAsPaid()` (existing behavior)

#### Scenario: Bold webhook when order is already in pending_payment
- **WHEN** Bold sends webhook with `status: SALE_APPROVED`
- **AND** the order is in `pending_payment` state
- **THEN** the order MUST transition to `paid` via `markAsPaid()` (existing behavior)

### Requirement: Customer receives appropriate notification based on payment type

The system SHALL send different notification messages based on whether the payment was a deposit (partial) or full payment.

#### Scenario: Deposit (partial payment) validated
- **WHEN** a payment is validated and it represents only the deposit amount
- **THEN** customer MUST receive: "Tu anticipo fue validado ✓ Queda pendiente el restante"
- **AND** admin does NOT receive a notification

#### Scenario: Full payment validated
- **WHEN** a payment is validated and it represents the full order amount
- **THEN** customer MUST receive: "Tu pago fue validado ✓ Tu pedido avanza"
- **AND** admin MUST receive `notifyNewPaidOrder` notification