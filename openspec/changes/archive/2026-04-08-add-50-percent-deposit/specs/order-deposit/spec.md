## ADDED Requirements

### Requirement: Order requires 50% deposit to confirm
The system SHALL require a 50% deposit payment before transitioning an order from the cart state to the payment preparation state. The deposit amount SHALL be calculated automatically as 50% of the order total.

#### Scenario: Cart confirmed creates order in awaiting deposit state
- **WHEN** customer confirms their cart with delivery details
- **THEN** the order is created with status `awaiting_deposit`
- **AND** the order has `depositAmount` set to 50% of total
- **AND** the order has `remainingAmount` set to the other 50%
- **AND** the order has `depositPaid` set to `false`

#### Scenario: Deposit amount is exactly 50% of order total
- **WHEN** an order with total of 100,000 COP is confirmed
- **THEN** `depositAmount` is 50,000 COP
- **AND** `remainingAmount` is 50,000 COP

### Requirement: Payment link generates for deposit amount
The system SHALL generate a payment link for the deposit amount (50% of order total) when the order enters `awaiting_deposit` state.

#### Scenario: Customer requests payment link for deposit
- **WHEN** customer requests payment link while order is in `awaiting_deposit` state
- **THEN** the payment link amount is set to the `depositAmount` value
- **AND** the payment reference includes the order ID and indicates it's a deposit

### Requirement: Deposit payment validates correct amount
The system SHALL validate that the payment amount matches the expected deposit amount before marking the deposit as paid.

#### Scenario: Payment matches deposit amount
- **WHEN** Bold webhook receives `SALE_APPROVED` for the deposit payment
- **AND** the payment amount equals the order's `depositAmount`
- **THEN** the order's `depositPaid` is set to `true`
- **AND** the order transitions to `pending_payment` state

#### Scenario: Payment is less than deposit amount
- **WHEN** Bold webhook receives `SALE_APPROVED` for an amount less than `depositAmount`
- **THEN** the payment is marked as failed
- **AND** the order remains in `awaiting_deposit` state
- **AND** customer is notified of the payment discrepancy

#### Scenario: Payment exceeds deposit amount
- **WHEN** Bold webhook receives `SALE_APPROVED` for an amount greater than `depositAmount`
- **THEN** the excess is applied to the order
- **AND** the order's `depositPaid` is set to `true`
- **AND** the order's `remainingAmount` is recalculated
- **AND** the order transitions to `pending_payment` state

### Requirement: Order details are selectable after deposit
The system SHALL allow customers to specify flavor, filling, and delivery date only after the deposit has been paid.

#### Scenario: Flavor selection blocked before deposit
- **WHEN** customer attempts to select flavor/filling while order is in `awaiting_deposit` state
- **THEN** the system rejects the request
- **AND** returns message indicating deposit must be paid first

#### Scenario: Flavor selection allowed after deposit
- **WHEN** customer selects flavor/filling while order is in `pending_payment` or later state
- **THEN** the selection is accepted
- **AND** stored with the order

### Requirement: Remaining amount collected at delivery
The system SHALL track the remaining 50% of the order total and generate a payment link for collection at the time of delivery.

#### Scenario: Order marked as delivered generates remaining payment
- **WHEN** order is marked as `delivered`
- **AND** `depositPaid` is `true`
- **AND** `remainingAmount` is greater than 0
- **THEN** a payment link is generated for the `remainingAmount`
- **AND** customer is notified with the payment link

### Requirement: Order cannot change size after deposit
The system SHALL prevent modifications to the order size (number of portions) after the deposit has been paid.

#### Scenario: Size change rejected after deposit
- **WHEN** customer attempts to change order quantity/portions after `depositPaid` is `true`
- **THEN** the request is rejected
- **AND** error message explains that size cannot change after deposit
