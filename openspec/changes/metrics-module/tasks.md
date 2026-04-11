# Tasks: Metrics Module

## Phase 1: Domain Layer

### T1.1: Metric Types and Interfaces
**Status**: 🔲 Pending
**Priority**: High
**Dependencies**: None

- [ ] Definir `METRIC_TYPE` const con los 5 tipos
- [ ] Definir `MetricType` type
- [ ] Definir `MetricSummary` interface
- [ ] Definir `TimePeriod` type

**Files**:
- `src/modules/metrics/domain/MetricTypes.ts`

**Acceptance Criteria**:
- Tipos compilan sin errores
- Incluye validación de valores aceptados

---

### T1.2: MetricRecord Entity
**Status**: 🔲 Pending
**Priority**: High
**Dependencies**: T1.1

- [ ] Definir `IMetricRecordData extends IEntityData`
- [ ] Crear clase `MetricRecord extends Entity<IMetricRecordData>`
- [ ] Agregar getters: metricType, customerId, orderId, timestamp, metadata
- [ ] Agregar factory method: `MetricRecord.create(type, customerId, metadata)`

**Files**:
- `src/modules/metrics/domain/MetricRecord.ts`

**Acceptance Criteria**:
- Entity extiende correctamente `Entity` del framework
- Getters exponen los campos tipados
- Timestamp se convierte de string ISO a Date

---

## Phase 2: Infrastructure Layer

### T2.1: MetricRepository
**Status**: 🔲 Pending
**Priority**: High
**Dependencies**: T1.2

- [ ] Crear `MetricRepository extends PgCrudRepository<MetricRecord>`
- [ ] Decorar con `@singleton()`
- [ ] Configurar tabla `metrics`
- [ ] Método `findByPeriod(period: TimePeriod)`
- [ ] Método `findByType(type, period)`
- [ ] Método `findByCustomerId(customerId)`

**Files**:
- `src/modules/metrics/infrastructure/MetricRepository.ts`

**Queries JSONB**:
- `(data->>'metricType') = 'conversation_closed'`
- `(data->>'timestamp') >= $1`
- `(data->>'customerId') = $1`

**Acceptance Criteria**:
- CRUD operations funcionando
- Consultas por período y tipo retornan resultados correctos
- Table creada automáticamente por PgCrudRepository

---

### T2.2: MetricsFormatter
**Status**: 🔲 Pending
**Priority**: Medium
**Dependencies**: T1.1

- [ ] Crear `MetricsFormatter` con `@injectable()`
- [ ] Método `formatSummary(summary, period)` → string WhatsApp
- [ ] Incluir emojis y formato legible
- [ ] Manejar caso de métricas vacías

**Files**:
- `src/modules/metrics/application/MetricsFormatter.ts`

**Acceptance Criteria**:
- Output formateado correctamente para WhatsApp
- Incluye todos los campos del summary

---

## Phase 3: Application Layer

### T3.1: MetricsCollector
**Status**: 🔲 Pending
**Priority**: High
**Dependencies**: T2.1

- [ ] Crear `MetricsCollector` con `@injectable()`
- [ ] Inyectar `MetricRepository` y `Logger`
- [ ] Método `trackConversationClosed(customerId, order)`
- [ ] Método `trackConversationAbandoned(customerId, context)`
- [ ] Método `trackConversationWithHuman(customerId, adminPhone)`
- [ ] Método `trackOrderCreated(customerId, order)`
- [ ] Método `trackPaymentCompleted(orderId, amount, provider)`
- [ ] Cada método crea un `MetricRecord` con metadata apropiada

**Files**:
- `src/modules/metrics/application/MetricsCollector.ts`

**Acceptance Criteria**:
- Cada track method crea un registro en la DB
- Metadata incluye campos relevantes por tipo
- Idempotente: no duplica métricas en llamadas consecutivas

---

### T3.2: MetricsQueryService
**Status**: 🔲 Pending
**Priority**: High
**Dependencies**: T2.1

- [ ] Crear `MetricsQueryService` con `@injectable()`
- [ ] Inyectar `MetricRepository`
- [ ] Método `getSummary(period: TimePeriod): Promise<MetricSummary>`
- [ ] Lógica de agregación: contar por tipo, sumar revenue, calcular ticket avg
- [ ] Calcular conversion rate: closed / (closed + abandoned)

**Files**:
- `src/modules/metrics/application/MetricsQueryService.ts`

**Acceptance Criteria**:
- Summary calcula correctamente para today, yesterday, week
- Revenue y ticket average correctos
- Maneja caso de cero registros sin error

---

## Phase 4: Admin Integration

### T4.1: MetricsAdminHandler
**Status**: 🔲 Pending
**Priority**: High
**Dependencies**: T3.1, T3.2, T2.2

- [ ] Crear `MetricsAdminHandler` con `@injectable()`
- [ ] Inyectar `MetricsQueryService` y `MetricsFormatter`
- [ ] Método `handle(args: string[]): Promise<string>`
- [ ] Parsear args: today, yesterday, week
- [ ] Devolver string formateado
- [ ] Default a today si no hay args

**Files**:
- `src/modules/metrics/infrastructure/MetricsAdminHandler.ts`

**Acceptance Criteria**:
- `@admin metrics` → resumen de hoy
- `@admin metrics week` → resumen de la semana
- Args inválidos → mensaje de ayuda

### T4.2: Integrar metrics en AdminCommandService
**Status**: 🔲 Pending
**Priority**: High
**Dependencies**: T4.1

- [ ] Inyectar `MetricsAdminHandler` en `AdminCommandService`
- [ ] Agregar case `'metrics'` en el switch del handle
- [ ] Agregar ayuda en `buildAdminHelpMessage`

**Files**:
- `src/modules/admin/application/AdminCommandService.ts`
- `src/modules/admin/application/AdminMessageFormatter.ts`

**Acceptance Criteria**:
- `@admin metrics` funciona desde WhatsApp
- Help incluye el comando metrics

---

## Phase 5: Integration Points

### T5.1: MetricsCollector en SalesAssistantModule
**Status**: 🔲 Pending
**Priority**: High
**Dependencies**: T3.1

- [ ] Inyectar `MetricsCollector` en `SalesAssistantModule`
- [ ] En `confirmOrder()`, después de crear orden:
  - `trackConversationClosed(customerId, order)`
  - `trackOrderCreated(customerId, order)`

**Files**:
- `src/modules/sales-assistant/SalesAssistantModule.ts`

**Acceptance Criteria**:
- Al confirmar orden se registran ambas métricas
- Error en track no rompe el flujo de venta (try/catch, log)

---

### T5.2: MetricsCollector en BoldWebhookController
**Status**: 🔲 Pending
**Priority**: High
**Dependencies**: T3.1

- [ ] Inyectar `MetricsCollector` en `BoldWebhookController`
- [ ] Cuando se procesa `payment.completed`:
  - `trackPaymentCompleted(orderId, amount, 'bold')`

**Files**:
- `src/controllers/BoldWebhookController.ts`

**Acceptance Criteria**:
- Al confirmar pago se registra métrica
- Error en track no rompe webhook (try/catch, log)

---

### T5.3: MetricsCollector en AdminCommandService (escalamiento)
**Status**: 🔲 Pending
**Priority**: Medium
**Dependencies**: T3.1

- [ ] Inyectar `MetricsCollector` en `AdminCommandService`
- [ ] Cuando un admin envía un comando que implica intervención:
  - Detectar si el customer tuvo actividad reciente
  - `trackConversationWithHuman(customerId, adminPhone)`

**Files**:
- `src/modules/admin/application/AdminCommandService.ts`

**Acceptance Criteria**:
- Se registra métrica cuando admin interviene
- No registra si el admin consulta algo sin relación a conversación activa

---

## Phase 6: Cron - Conversaciones Abandonadas

### T6.1: ConversationInactivityCron
**Status**: 🔲 Pending
**Priority**: High
**Dependencies**: T3.1, T5.1

- [ ] Crear `ConversationInactivityCron` con `@cron()`
- [ ] Ejecutar cada 5 min (configurable)
- [ ] Lógica:
  1. Buscar customers con métricas en últimas 2 horas
  2. Para cada customer, encontrar último evento
  3. Si último evento > threshold (15 min configurable) y no hay order closed → abandoned
  4. Idempotente: si ya tiene abandoned, skip
- [ ] Configurar threshold vía env: `METRICS_INACTIVITY_THRESHOLD_MINUTES`
- [ ] Configurar intervalo vía env: `METRICS_INACTIVITY_CRON_MINUTES`

**Files**:
- `src/modules/metrics/infrastructure/ConversationInactivityCron.ts`

**Acceptance Criteria**:
- Cron detecta abandono correctamente
- No duplica métricas de abandono
- Threshold configurable
- Log de operaciones

---

## Phase 7: Module Registration

### T7.1: MetricsModule
**Status**: 🔲 Pending
**Priority**: High
**Dependencies**: T3.1, T3.2, T4.1, T6.1

- [ ] Crear `MetricsModule` como mindset module (opcional para LLM tools)
- [ ] Exportar servicios públicos en `index.ts`
- [ ] Importar módulo en `run.ts`

**Files**:
- `src/modules/metrics/infrastructure/MetricsModule.ts`
- `src/modules/metrics/index.ts`
- `src/run.ts`

**Acceptance Criteria**:
- Module se registra al iniciar la app
- Todos los servicios resolubles via DI
- Cron se ejecuta en el intervalo configurado

---

## Phase 8: Tests

### T8.1: MetricsCollector Unit Tests
**Status**: 🔲 Pending
**Priority**: High
**Dependencies**: T3.1

- [ ] Test trackConversationClosed
- [ ] Test trackConversationAbandoned
- [ ] Test trackConversationWithHuman
- [ ] Test trackOrderCreated
- [ ] Test trackPaymentCompleted
- [ ] Mock MetricRepository

**Files**:
- `src/modules/metrics/application/MetricsCollector.unit.test.ts`

**Acceptance Criteria**:
- Cada método crea registro con tipo y metadata correctos
- Tests pasan en aislamiento

---

### T8.2: MetricsQueryService Unit Tests
**Status**: 🔲 Pending
**Priority**: High
**Dependencies**: T3.2

- [ ] Test getSummary con datos de hoy
- [ ] Test getSummary con datos de la semana
- [ ] Test getSummary sin datos (cero registros)
- [ ] Test cálculo de conversion rate
- [ ] Test cálculo de ticket average
- [ ] Mock MetricRepository

**Files**:
- `src/modules/metrics/application/MetricsQueryService.unit.test.ts`

**Acceptance Criteria**:
- Summary calcula correctamente en todos los casos
- Cero registros no lanza error

---

### T8.3: MetricsFormatter Unit Tests
**Status**: 🔲 Pending
**Priority**: Medium
**Dependencies**: T2.2

- [ ] Test formatSummary con datos
- [ ] Test formatSummary sin datos
- [ ] Test formato para diferentes períodos

**Files**:
- `src/modules/metrics/application/MetricsFormatter.unit.test.ts`

**Acceptance Criteria**:
- Output es legible y correcto

---

### T8.4: Integration Tests
**Status**: 🔲 Pending
**Priority**: Medium
**Dependencies**: T7.1, T5.1, T5.2

- [ ] Test flujo completo: confirmar orden → métricas registradas
- [ ] Test flujo completo: webhook pago → métrica registrada
- [ ] Test @admin metrics today → respuesta correcta

**Files**:
- `tests/integration/metrics.test.ts`

**Acceptance Criteria**:
- Flujo end-to-end funciona
- Métricas se persisten en DB real

---

## Phase 9: Documentation

### T9.1: Update README
**Status**: 🔲 Pending
**Priority**: Low
**Dependencies**: All above

- [ ] Documentar comando `@admin metrics`
- [ ] Documentar variables de entorno:
  - `METRICS_INACTIVITY_THRESHOLD_MINUTES`
  - `METRICS_INACTIVITY_CRON_MINUTES`
- [ ] Agregar sección de métricas disponibles

**Files**:
- `README.md`

---

## Summary

| Phase | Tasks | Priority |
|-------|-------|----------|
| 1. Domain | 2 | High |
| 2. Infrastructure | 2 | High |
| 3. Application | 2 | High |
| 4. Admin Integration | 2 | High |
| 5. Integration Points | 3 | High |
| 6. Cron | 1 | High |
| 7. Module Registration | 1 | High |
| 8. Tests | 4 | Medium |
| 9. Documentation | 1 | Low |

**Total**: 18 tasks

**Critical Path**: T1.1 → T1.2 → T2.1 → T3.1 → T5.1 → T6.1 → T7.1 → T8.1
