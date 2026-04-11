# Metrics Module

## Why

El bot vende y opera sin visibilidad. No hay forma de saber cuántas conversaciones se cerraron, cuántas se abandonaron, cuánto se vendió hoy, o cuántas veces un humano tuvo que intervenir.

## What Changes

- Se agrega un módulo `metrics` independiente, extractable a otra aplicación.
- Se registran métricas clave: conversaciones cerradas, abandonadas, con humano, órdenes creadas y pagos completados.
- Se expone `@admin metrics [today|week]` para consultar resumen.
- Se agrega un cron que detecta conversaciones abandonadas por inactividad.
- Se inyecta `MetricsCollector` en los puntos clave: `SalesAssistantModule`, `AdminCommandService`, `BoldWebhookController`.

## Capabilities

### New Capabilities

- `bot-metrics`: Registro y consulta de métricas del bot (conversaciones cerradas, abandonadas, con humano, órdenes, pagos) + comando `@admin metrics`.

### Modified Capabilities

- `sales-assistant-orchestration`: Se inyecta `MetricsCollector` para registrar `conversation_closed` y `order_created` al confirmar orden.
- `admin-commands`: Se agrega subcomando `metrics` al parser y dispatch de `AdminCommandService`.
- `payment-webhook`: Se inyecta `MetricsCollector` en `BoldWebhookController` para registrar `payment_completed`.

## Impact

- `src/modules/metrics/` — nuevo módulo completo
  - `domain/MetricTypes.ts`
  - `domain/MetricRecord.ts` — Entity
  - `application/MetricsCollector.ts`
  - `application/MetricsQueryService.ts`
  - `application/MetricsFormatter.ts`
  - `infrastructure/MetricRepository.ts` — PgCrudRepository
  - `infrastructure/ConversationInactivityCron.ts`
  - `infrastructure/MetricsModule.ts` — mindset module
  - `infrastructure/MetricsAdminHandler.ts`
  - `index.ts`
- `src/modules/sales-assistant/SalesAssistantModule.ts` — se inyecta MetricsCollector
- `src/modules/admin/application/AdminCommandService.ts` — se agrega comando metrics
- `src/controllers/BoldWebhookController.ts` — se inyecta MetricsCollector
- `src/run.ts` — se importa metrics module

## Non-goals

- No se implementa dashboard visual (solo texto por WhatsApp).
- No se implementa EventBus (se usa inyección directa para mantenerlo simple).
- No se agregan métricas de productos top, tiempo promedio de conversación, ni horarios pico (futuro).
- No se crea API REST para métricas (solo comando @admin por ahora).
