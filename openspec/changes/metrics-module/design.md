# Diseño Técnico: Metrics Module

## Objetivo

Crear un módulo de métricas independiente, extractable a otra aplicación, que registre y consulte métricas clave del bot vendedor por WhatsApp.

## Principio de Diseño

El módulo debe poder extraerse sin cambios mayores:
- La Entity solo depende de `Entity` del framework.
- El repository solo depende de `PgCrudRepository`.
- `MetricsCollector` no importa de orders, catalog, payments — solo recibe datos.
- Los módulos de negocio importan `metrics`, nunca al revés.

```
Dependencias (unidireccional):

  orders  ──►  metrics
  admin   ──►  metrics
  payments ─►  metrics
  metrics  ──►  (nada del dominio, solo framework)
```

## Estructura

```
src/modules/metrics/
├── domain/
│   ├── MetricTypes.ts          ← MetricType, MetricSummary, TimePeriod
│   └── MetricRecord.ts         ← IMetricRecordData + Entity
├── application/
│   ├── MetricsCollector.ts     ← Registrar métricas (track)
│   ├── MetricsQueryService.ts  ← Consultar métricas (query)
│   └── MetricsFormatter.ts     ← Formatear respuesta WhatsApp
├── infrastructure/
│   ├── MetricRepository.ts     ← PgCrudRepository<MetricRecord>
│   ├── ConversationInactivityCron.ts  ← Detecta abandono
│   ├── MetricsAdminHandler.ts  ← @admin metrics handler
│   └── MetricsModule.ts        ← mindset module (opcional para LLM)
└── index.ts
```

## Domain

### MetricTypes

```typescript
export const METRIC_TYPE = {
  CONVERSATION_CLOSED: 'conversation_closed',       // Bot cerró venta
  CONVERSATION_ABANDONED: 'conversation_abandoned', // Inactividad > threshold
  CONVERSATION_WITH_HUMAN: 'conversation_with_human', // Admin intervino
  ORDER_CREATED: 'order_created',                   // Orden confirmada
  PAYMENT_COMPLETED: 'payment_completed',           // Pago confirmado
} as const

export type MetricType = (typeof METRIC_TYPE)[keyof typeof METRIC_TYPE]

export interface MetricSummary {
  date: string
  totalClosed: number
  totalAbandoned: number
  totalWithHuman: number
  totalOrders: number
  totalPayments: number
  revenue: number
  ticketAverage: number
  conversionRate: number  // closed / (closed + abandoned)
}

export type TimePeriod = 'today' | 'yesterday' | 'week'
```

### MetricRecord (Entity)

```typescript
export interface IMetricRecordData extends IEntityData {
  _type: 'metric'
  metricType: MetricType
  customerId: string
  orderId?: string
  timestamp: string        // ISO
  metadata: Record<string, unknown>
}

export class MetricRecord extends Entity<IMetricRecordData> {
  get metricType(): MetricType
  get customerId(): string
  get orderId(): string | undefined
  get timestamp(): Date
  get metadata(): Record<string, unknown>
}
```

Metadata por tipo:
```
conversation_closed:   { orderId, total, itemCount, durationMinutes }
conversation_abandoned: { lastActivityAt, lastState, cartValue }
conversation_with_human: { adminPhone, reason }
order_created:         { orderId, total, itemCount, serviceMode }
payment_completed:     { orderId, amount, provider }
```

## Infrastructure

### MetricRepository

```typescript
@singleton()
export class MetricRepository extends PgCrudRepository<MetricRecord> {
  constructor(pool: Pool) {
    super(pool, { table: 'metrics', constructor: MetricRecord })
  }

  // Consultas especializadas
  async findByPeriod(period: TimePeriod): Promise<MetricRecord[]>
  async findByType(type: MetricType, period: TimePeriod): Promise<MetricRecord[]>
  async findByCustomerId(customerId: string): Promise<MetricRecord[]>
}
```

La tabla `metrics` la crea automáticamente PgCrudRepository.

## Application

### MetricsCollector

```typescript
@injectable()
export class MetricsCollector {
  constructor(
    private repo: MetricRepository,
    private logger: Logger,
  ) {}

  async trackConversationClosed(customerId: string, order: Order): Promise<void> {
    await this.repo.create(new MetricRecord({
      _type: 'metric',
      metricType: METRIC_TYPE.CONVERSATION_CLOSED,
      customerId,
      orderId: order.id,
      timestamp: new Date().toISOString(),
      metadata: {
        total: order.total,
        itemCount: order.getItemCount(),
      },
    }))
  }

  async trackConversationAbandoned(customerId: string, ctx: {
    lastActivityAt: string
    lastState?: string
    cartValue?: number
  }): Promise<void>

  async trackConversationWithHuman(customerId: string, adminPhone: string): Promise<void>

  async trackOrderCreated(customerId: string, order: Order): Promise<void>

  async trackPaymentCompleted(orderId: string, amount: number, provider: string): Promise<void>
}
```

### MetricsQueryService

```typescript
@injectable()
export class MetricsQueryService {
  constructor(private repo: MetricRepository) {}

  async getSummary(period: TimePeriod): Promise<MetricSummary> {
    const records = await this.repo.findByPeriod(period)
    return this.computeSummary(records, period)
  }

  private computeSummary(records: MetricRecord[], period: TimePeriod): MetricSummary {
    // Agrupa por metricType, calcula totales, revenue, ticket avg, conversion rate
  }
}
```

### MetricsFormatter

```typescript
@injectable()
export class MetricsFormatter {
  formatSummary(summary: MetricSummary, period: TimePeriod): string
}
```

Output ejemplo:
```
📊 Métricas de Hoy (10 Abr)

Conversaciones cerradas:    23 ✓
Órdenes creadas:            23 📦
Pagos completados:          18 💰
Conversaciones con humano:   3 🤝
Conversaciones abandonadas:  5 ✗
Revenue total:              $45.200
Ticket promedio:            $1.965
Tasa de conversión:         82%
```

## Puntos de Integración

### 1. SalesAssistantModule → confirmOrder

```typescript
// En SalesAssistantModule.confirmOrder()
// después de crear la orden exitosamente
await this.metricsCollector.trackConversationClosed(customerId, order)
await this.metricsCollector.trackOrderCreated(customerId, order)
```

### 2. BoldWebhookController → payment.completed

```typescript
// En BoldWebhookController, cuando se procesa payment.completed
await this.metricsCollector.trackPaymentCompleted(orderId, amount, 'bold')
```

### 3. AdminCommandService → escalamiento

```typescript
// En AdminCommandService.handle(), cuando un admin responde
// en medio de una conversación activa del customer
// Detectamos: si el customer tuvo actividad reciente en el mindset
await this.metricsCollector.trackConversationWithHuman(customerId, adminPhone)
```

### 4. ConversationInactivityCron → detección de abandono

```typescript
@cron({ name: 'conversation-inactivity', cron: '*/5 * * * *' })  // cada 5 min
export class ConversationInactivityCron {
  constructor(
    private metricsCollector: MetricsCollector,
    private customerService: CustomerService,
  ) {}

  async handle() {
    // 1. Buscar customers con actividad en últimas 2 horas
    // 2. Para cada uno, buscar último metric event
    // 3. Si último event > INACTIVITY_THRESHOLD (15 min)
    //    y no hay order cerrada → track abandoned
    // 4. Idempotente: si ya tiene abandoned, skip
  }
}
```

Threshold configurable:
```
METRICS_INACTIVITY_THRESHOLD_MINUTES=15
METRICS_INACTIVITY_CRON_MINUTES=5
```

## Comando @admin metrics

Se agrega al `AdminCommandService` existente como un subcomando más:

```
@admin metrics           → Resumen de hoy
@admin metrics today     → Resumen de hoy
@admin metrics yesterday → Resumen de ayer
@admin metrics week      → Resumen de la semana
```

El `MetricsAdminHandler` se encarga de formatear y devolver la respuesta.

```typescript
// En AdminCommandService.handle() → nuevo case
case 'metrics':
  return await this.metricsAdminHandler.handle(command.args)
```

## Métricas de Conversación Cerrada

Una conversación se considera "cerrada por el bot" cuando:
1. El customer confirma una orden (`confirmOrder` en SalesAssistantModule)
2. La orden se crea exitosamente
3. Se registra `conversation_closed` + `order_created` simultáneamente

## Métricas de Conversación Abandonada

Una conversación se considera "abandonada" cuando:
1. El customer tuvo actividad reciente (en últimas 2 horas)
2. No hay actividad en los últimos N minutos (configurable, default 15)
3. No se creó una orden en esa sesión
4. El cron lo detecta y registra `conversation_abandoned`

## Métricas de Conversación con Humano

Una conversación se considera "con apoyo de humano" cuando:
1. Un admin (verificado por AdminAuthorization) envía un comando `@admin`
2. El customer tiene actividad reciente (está en medio de una conversación)
3. Se registra `conversation_with_human` con adminPhone

## Extractabilidad

Para extraer el módulo a otra aplicación:

```
1. Copiar src/modules/metrics/ al nuevo repo
2. Implementar MetricRepository con su Pool
3. MetricsCollector expone REST API o gRPC en vez de inyección directa
4. Los eventos llegan via webhook, queue, o polling
5. Sin cambios en domain/Application
```

El módulo no tiene dependencias circulares — todo fluye hacia adentro.
