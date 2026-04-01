## ADDED Requirements

### Requirement: Business schedule is stored with timezone
The system MUST store a weekly business-hours schedule for each business together with an explicit timezone.

#### Scenario: Load configured schedule
- **WHEN** the system reads the current schedule for a business
- **THEN** it returns the configured weekly opening and closing windows plus the timezone

#### Scenario: Missing schedule uses a safe default
- **WHEN** a business does not yet have a stored schedule
- **THEN** the system MUST treat the business as open all day in the configured timezone until a schedule is defined

### Requirement: Business open/closed status is deterministic
The system MUST determine whether a business is open for a given timestamp using the stored schedule and timezone.

#### Scenario: Business is open during configured hours
- **WHEN** the current time falls inside an allowed opening window
- **THEN** the system MUST report the business as open

#### Scenario: Business is closed outside configured hours
- **WHEN** the current time falls outside all allowed opening windows
- **THEN** the system MUST report the business as closed

### Requirement: Next open time is available for closed periods
The system MUST calculate the next time the business will open when it is currently closed.

#### Scenario: Next open time on the same day
- **WHEN** the business is closed but will open later the same day
- **THEN** the system MUST return that same-day opening time

#### Scenario: Next open time on a later day
- **WHEN** the business is closed for the rest of the current day
- **THEN** the system MUST return the next opening time on a future day

### Requirement: Sales flow is blocked outside business hours
The system MUST prevent customer-facing sales flows from creating or confirming orders when the business is closed.

#### Scenario: Order attempt outside hours
- **WHEN** a customer attempts to start or continue a sales flow while the business is closed
- **THEN** the system MUST stop the flow and return a closed-state response

#### Scenario: Closed-state response includes guidance
- **WHEN** the system blocks the flow because the business is closed
- **THEN** the response MUST explain that the business is closed and SHOULD include the next open time when available

### Requirement: Closed-state errors use the shared business-hours error
The system MUST use the shared business-hours error contract for closed-state failures.

#### Scenario: Service rejects sales outside hours
- **WHEN** a service evaluates a request while the business is closed
- **THEN** it MUST raise or return the shared business-hours error contract

#### Scenario: Error carries next open time
- **WHEN** the closed-state error includes a next opening time
- **THEN** downstream handlers MUST be able to read and display that time
