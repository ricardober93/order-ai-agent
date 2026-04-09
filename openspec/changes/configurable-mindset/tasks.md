## 1. BusinessConfig Contract

- [x] 1.1 Create `src/mindsets/BusinessConfig.ts` with `BusinessConfig` interface and `WorkflowPhase` type
- [x] 1.2 Export `WorkflowPhase` interface for use in implementations

## 2. DefaultBusinessConfig

- [x] 2.1 Create `DefaultBusinessConfig` that reproduces current hardcoded `MyMindset` behavior
- [x] 2.2 Include five standard workflow phases in English order: descubrir, cotizar, cerrar, personalizar, seguir
- [x] 2.3 Include generic description, personality, emotions, skills, and limits

## 3. TortaBusinessConfig (Example)

- [x] 3.1 Create `TortaBusinessConfig` as example implementation for cake business
- [x] 3.2 Include torta-specific workflow phases: detectar necesidad → mostrar opciones → confirmar anticipo → personalizar sabor → seguir entrega
- [x] 3.3 Include torta-specific skills: cotizar por porciones, manejar anticipo 50%, guiar personalización post-pago

## 4. MyMindset Refactor

- [x] 4.1 Refactor `MyMindset` to accept `BusinessConfig` via constructor injection
- [x] 4.2 Update `context()` to use `BusinessConfig.description`
- [x] 4.3 Update `identity()` to return `personality` and `emotions` from BusinessConfig
- [x] 4.4 Update `workflow()` to render phases as structured string
- [x] 4.5 Update `skills()` to use `BusinessConfig.skills`
- [x] 4.6 Update `limits()` to use `BusinessConfig.limits`

## 5. Bootstrap Integration

- [x] 5.1 Register `BusinessConfig` interface in DI container in `src/bootstrap.ts`
- [x] 5.2 Register `DefaultBusinessConfig` as default implementation
- [x] 5.3 Inject `BusinessConfig` into `MyMindset` constructor

## 6. Environment Variable Support

- [x] 6.1 Add `BUSINESS_CONFIG` environment variable support in bootstrap
- [x] 6.2 Map `BUSINESS_CONFIG=torta` to `TortaBusinessConfig`
- [x] 6.3 Map unknown values to `DefaultBusinessConfig` (graceful fallback)

## 7. Testing

- [x] 7.1 Update existing `MyMindset` unit tests to work with configurable approach
- [x] 7.2 Add unit tests for `BusinessConfig` interface contract
- [x] 7.3 Add unit tests for `DefaultBusinessConfig` produces same output as original
- [ ] 7.4 Add manual smoke test running bot locally with default config
- [ ] 7.5 Add manual smoke test running bot with torta config

## 8. Documentation

- [x] 8.1 Add decision record in `docs/adr/0002-configurable-mindset-with-businessconfig.md`
- [x] 8.2 Add configuration guide in `docs/mindset-configuration.md`