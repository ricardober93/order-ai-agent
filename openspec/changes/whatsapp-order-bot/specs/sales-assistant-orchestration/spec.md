## ADDED Requirements

### Requirement: Customer sales messages are routed through shared orchestration
The system MUST route non-admin customer messages through a shared sales orchestration layer after customer resolution and business-hours checks succeed.

#### Scenario: Customer sends a normal sales message
- **WHEN** a customer sends a non-admin message during allowed business hours
- **THEN** the system MUST pass the message to the shared sales orchestration layer

#### Scenario: Customer message is handled consistently across channels
- **WHEN** the same sales message is received through `cmd` or WhatsApp
- **THEN** the system MUST use the same sales orchestration behavior for both channels

### Requirement: Sales functionality is exposed as invocable mindset modules
The system MUST expose sales capabilities as framework-discoverable mindset modules so the bot can invoke them dynamically during a conversation.

#### Scenario: The mindset needs a business action
- **WHEN** the conversation requires a catalog, order, payment, or customer action
- **THEN** the system MUST make that action available through a module method that the framework can discover and invoke

#### Scenario: Module descriptions are available to the model
- **WHEN** a module method is exposed to the mindset
- **THEN** the system MUST provide a description that explains when the method should be used and what data it needs

### Requirement: Sales orchestration can resolve customer context
The system MUST resolve the active customer context before any sales action that depends on customer-specific state.

#### Scenario: A returning customer starts a purchase
- **WHEN** the customer asks to buy a product or resume an order
- **THEN** the system MUST resolve the customer identity before creating or updating sales state

#### Scenario: A customer profile does not yet exist
- **WHEN** the customer sends a message for the first time
- **THEN** the system MUST create or reuse the customer record before continuing with the sales flow

### Requirement: Sales orchestration can perform catalog, cart, order, and payment actions
The system MUST support actions for browsing the catalog, adding or updating cart items, confirming an order, and generating a payment link for the active order.

#### Scenario: Customer wants to see products
- **WHEN** the customer asks for available products or categories
- **THEN** the system MUST return catalog data that can be used to guide the conversation

#### Scenario: Customer adds an item to the cart
- **WHEN** the customer selects a valid product and quantity
- **THEN** the system MUST update the cart and return the new cart summary

#### Scenario: Customer confirms the order
- **WHEN** the customer confirms the purchase after the cart is complete
- **THEN** the system MUST create or update the order and make it eligible for payment

#### Scenario: Customer requests a payment link
- **WHEN** the order is ready for payment
- **THEN** the system MUST generate a Bold payment link and make it available to the customer

### Requirement: Sales module inputs are validated before execution
The system MUST validate structured inputs for module calls and reject missing or malformed customer, product, order, or payment data.

#### Scenario: Product input is invalid
- **WHEN** a module receives a missing or invalid product identifier
- **THEN** the system MUST reject the call with a validation error and perform no mutation

#### Scenario: Order input is invalid
- **WHEN** a module receives an invalid order identifier or status transition
- **THEN** the system MUST reject the call with a safe error response

### Requirement: Sales orchestration preserves admin and closed-hours guards
The system MUST keep admin command routing and business-hours blocking outside the sales module flow so those guards run before normal customer orchestration.

#### Scenario: Admin command is received
- **WHEN** a message uses the admin prefix
- **THEN** the system MUST route it to the admin command layer instead of the sales orchestration

#### Scenario: Business is closed
- **WHEN** the business-hours guard reports the store is closed
- **THEN** the system MUST stop the sales flow and return the closed-state response instead of invoking sales modules

