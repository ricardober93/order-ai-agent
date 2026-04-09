## ADDED Requirements

### Requirement: BusinessConfig contract defines configurable mindset content
The system SHALL provide a `BusinessConfig` interface that defines all configurable aspects of the mindset: business description, personality, emotions, workflow phases, skills, and business rules.

#### Scenario: DefaultBusinessConfig reproduces current mindset behavior
- **WHEN** no custom BusinessConfig is registered in the DI container
- **THEN** the system SHALL use `DefaultBusinessConfig` that produces the same context, skills, and limits strings as the current hardcoded `MyMindset`

#### Scenario: Custom BusinessConfig overrides specific fields
- **WHEN** a custom BusinessConfig is registered (e.g., `TortaBusinessConfig`)
- **THEN** the mindset SHALL use the custom values for all BusinessConfig fields

#### Scenario: BusinessConfig provides workflow phases
- **WHEN** `workflow()` is called on MyMindset
- **THEN** it SHALL render the phases from `BusinessConfig.workflowPhases` as a structured string, with each phase showing its name and description

### Requirement: MyMindset reads all content from BusinessConfig
The `MyMindset` class SHALL receive `BusinessConfig` via constructor injection and use it to build all prompt content. It SHALL NOT contain hardcoded prompt strings.

#### Scenario: Context uses BusinessConfig description
- **WHEN** `context()` is called
- **THEN** it SHALL include `BusinessConfig.description` in the returned string

#### Scenario: Identity includes personality and emotions from BusinessConfig
- **WHEN** `identity()` is called
- **THEN** it SHALL return an `IMindsetIdentity` with `personality` from `BusinessConfig.personality` and `emotions` from `BusinessConfig.emotions`

#### Scenario: Skills uses BusinessConfig capabilities
- **WHEN** `skills()` is called
- **THEN** it SHALL return the `BusinessConfig.skills` string

#### Scenario: Limits uses BusinessConfig business rules
- **WHEN** `limits()` is called
- **THEN** it SHALL return the `BusinessConfig.limits` string

#### Scenario: Workflow renders phases from BusinessConfig
- **WHEN** `workflow()` is called
- **THEN** it SHALL join each phase name and description into a readable string, ordered as defined in `BusinessConfig.workflowPhases`

### Requirement: WorkflowPhase structure defines conversational flow
The system SHALL define a `WorkflowPhase` interface with `name` and `description` fields that represent a conversational phase, not a rigid numbered step.

#### Scenario: A phase has a name and description
- **WHEN** a `WorkflowPhase` is defined
- **THEN** it SHALL have a `name` string (the phase identifier) and a `description` string (guidance for the LLM)

#### Scenario: DefaultBusinessConfig provides five standard phases
- **WHEN** `DefaultBusinessConfig.workflowPhases` is accessed
- **THEN** it SHALL contain exactly five phases: descubrir, cotizar, cerrar, personalizar, seguir — each with a concrete description

#### Scenario: TortaBusinessConfig provides torta-specific phases
- **WHEN** `TortaBusinessConfig.workflowPhases` is accessed
- **THEN** it SHALL contain phases tailored to a custom cake order flow including flavor selection, decoration details, and deposit requirements

### Requirement: BusinessConfig is registered in the DI container
The system SHALL register a `BusinessConfig` implementation in the framework's DI container during bootstrap so that `MyMindset` can receive it via constructor injection.

#### Scenario: Bootstrap registers DefaultBusinessConfig by default
- **WHEN** the application starts without a custom BusinessConfig registration
- **THEN** `bootstrap.ts` SHALL register `DefaultBusinessConfig` as the `BusinessConfig` implementation

#### Scenario: Bootstrap registers a custom BusinessConfig
- **WHEN** the application configuration specifies a custom BusinessConfig
- **THEN** `bootstrap.ts` SHALL register that custom implementation instead of the default

### Requirement: MyMindset unit tests cover configurable content
The `MyMindset` unit tests SHALL verify that the mindset correctly delegates to BusinessConfig and renders expected prompt content.

#### Scenario: Test with DefaultBusinessConfig
- **WHEN** MyMindset is constructed with DefaultBusinessConfig
- **THEN** each method (`context`, `identity`, `workflow`, `skills`, `limits`) SHALL return non-empty strings matching the default behavior

#### Scenario: Test with custom BusinessConfig
- **WHEN** MyMindset is constructed with a mock BusinessConfig
- **THEN** each method SHALL return content derived from the mock config, not from hardcoded strings

## MODIFIED Requirements

### Requirement: The repository provides a single operator guide for MVP startup
The system MUST provide a root-level guide that explains how to install dependencies, configure the environment, and start the MVP in its supported channels. The guide MUST now also document the `BUSINESS_CONFIG` environment variable for selecting a predefined business configuration.

#### Scenario: A new operator opens the repository
- **WHEN** the operator looks for how to run the bot locally
- **THEN** the repository MUST present a root guide with the required startup steps, supported commands, and the `BUSINESS_CONFIG` variable options

#### Scenario: The operator selects a business configuration
- **WHEN** the operator sets `BUSINESS_CONFIG=torta`
- **THEN** the bot SHALL use `TortaBusinessConfig` for its mindset content