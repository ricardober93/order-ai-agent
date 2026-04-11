## ADDED Requirements

### Requirement: Metrics can be recorded for key bot events
The system MUST record metric records for conversation outcomes, order creation, and payment completion.

#### Scenario: Bot closes a sale successfully
- **WHEN** a customer confirms an order through the sales assistant
- **THEN** the system MUST record a `conversation_closed` metric with orderId, total, and itemCount
- **AND** the system MUST record an `order_created` metric with the same order data

#### Scenario: Payment is completed via Bold webhook
- **WHEN** a Bold webhook confirms payment for an order
- **THEN** the system MUST record a `payment_completed` metric with orderId, amount, and provider

#### Scenario: Admin intervenes in an active conversation
- **WHEN** an admin sends an `@admin` command for a customer with recent activity
- **THEN** the system MUST record a `conversation_with_human` metric with the admin phone

#### Scenario: Metric recording fails
- **WHEN** an error occurs while recording a metric
- **THEN** the system MUST log the error but MUST NOT break the primary business flow

### Requirement: Abandoned conversations are detected automatically
The system MUST detect conversations abandoned due to customer inactivity using a scheduled cron job.

#### Scenario: Customer stops responding mid-conversation
- **WHEN** a customer has no activity for more than the configured threshold (default 15 minutes)
- **AND** no order was created in that conversation
- **THEN** the system MUST record a `conversation_abandoned` metric with customerId and last activity timestamp

#### Scenario: Abandonment detection is idempotent
- **WHEN** the cron runs again for a customer already marked as abandoned
- **THEN** the system MUST NOT record a duplicate `conversation_abandoned` metric

#### Scenario: Inactivity threshold is configurable
- **WHEN** the environment variable `METRICS_INACTIVITY_THRESHOLD_MINUTES` is set
- **THEN** the system MUST use that value as the inactivity threshold instead of the default

### Requirement: Metrics can be queried by time period
The system MUST support querying aggregated metrics for specific time periods.

#### Scenario: Query metrics for today
- **WHEN** a query requests the "today" period
- **THEN** the system MUST return a summary with counts of all metric types, revenue, ticket average, and conversion rate

#### Scenario: Query metrics for the week
- **WHEN** a query requests the "week" period
- **THEN** the system MUST return a summary covering the last 7 days

#### Scenario: No metrics exist for the period
- **WHEN** a query requests a period with no recorded metrics
- **THEN** the system MUST return a summary with all zeros without error

### Requirement: Admin can view metrics via WhatsApp command
The system MUST expose a `@admin metrics` command that returns a formatted summary for WhatsApp.

#### Scenario: Admin requests today's metrics
- **WHEN** an admin sends `@admin metrics` or `@admin metrics today`
- **THEN** the system MUST return a formatted summary of today's metrics via WhatsApp

#### Scenario: Admin requests weekly metrics
- **WHEN** an admin sends `@admin metrics week`
- **THEN** the system MUST return a formatted summary of the week's metrics

#### Scenario: Admin requests yesterday's metrics
- **WHEN** an admin sends `@admin metrics yesterday`
- **THEN** the system MUST return a formatted summary of yesterday's metrics

#### Scenario: Admin sends invalid metrics subcommand
- **WHEN** an admin sends `@admin metrics invalid`
- **THEN** the system MUST return a help message listing available subcommands

### Requirement: The metrics module is extractable to another application
The metrics module MUST be designed so it can be extracted to a separate application without changes to its domain or application layer.

#### Scenario: Module has no circular dependencies
- **WHEN** the metrics module is analyzed
- **THEN** it MUST NOT import from orders, catalog, payments, or admin modules
- **AND** only the domain and application layers must depend on the framework

#### Scenario: MetricsStore interface is standalone
- **WHEN** the module's interfaces are reviewed
- **THEN** the MetricRepository and related types MUST be usable without any bot-specific imports

### Requirement: Metrics are persisted using the framework's Entity pattern
The system MUST use `Entity` and `PgCrudRepository` from the framework for metric persistence.

#### Scenario: MetricRecord is created
- **WHEN** a metric is recorded
- **THEN** a `MetricRecord` entity MUST be created with `_type: 'metric'` and persisted via `PgCrudRepository`

#### Scenario: Metrics are queryable by type and period
- **WHEN** metrics are queried
- **THEN** the repository MUST support filtering by `metricType` and timestamp range via JSONB queries
