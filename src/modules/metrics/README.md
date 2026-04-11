# Metrics Module

Módulo de métricas para el bot vendedor de WhatsApp. Registra conversaciones cerradas, abandonadas, con humano, órdenes creadas y pagos completados. Expone consulta vía `@admin metrics`.

## Arquitectura

```
┌──────────────────────────────────────────────────────────────────┐
│                        Metrics Module                            │
│                                                                  │
│  ┌──────────────┐    ┌──────────────────┐    ┌───────────────┐  │
│  │  MetricTypes │───▶│  MetricRecord    │───▶│ MetricRepo    │  │
│  │  (constants) │    │  (Entity)        │    │ (PgCrudRepo)  │  │
│  └──────────────┘    │                  │    └───────────────┘  │
│                      │  Factory methods │          │             │
│  ┌──────────────┐    │  conversation_  │          │             │
│  │ AbandonCtx   │    │  abandoned()    │          ▼             │
│  └──────────────┘    │  conversation_  │    ┌───────────────┐  │
│                      │  withHuman()    │    │  PG:          │  │
│  ┌──────────────┐    │  conversation_  │    │  order_bot_   │  │
│  │ MetricSummary│    │  closed()       │    │  metrics.data │  │
│  └──────────────┘    │  order_created()│    └───────────────┘  │
│                      │  payment_       │                        │
│                      │  completed()    │                        │
│                      └──────────────────┘                        │
│                                                                  │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │              Application Layer                            │   │
│  │                                                           │   │
│  │  MetricsCollector ──────▶ track methods                   │   │
│  │       │                                                   │   │
│  │       ▼                                                   │   │
│  │  MetricsQueryService ──▶ getSummary (aggregation SQL)     │   │
│  │       │                                                   │   │
│  │       ▼                                                   │   │
│  │  MetricsFormatter ──────▶ format WhatsApp message         │   │
│  └──────────────────────────────────────────────────────────┘   │
│                                                                  │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │              Infrastructure Layer                         │   │
│  │                                                           │   │
│  │  MetricsAdminHandler ──▶ @admin metrics [today|week]     │   │
│  │  ConversationInactivityCron ──▶ detecta abandono          │   │
│  └──────────────────────────────────────────────────────────┘   │
└──────────────────────────────────────────────────────────────────┘
```

## Principios de Diseño

### Extractable

El módulo está diseñado para poder extraerse a otra aplicación sin cambios en domain ni application:

```
┌─────────────────────────────────────────────┐
│         Dependencias (unidireccional)        │
│                                              │
│  orders  ──────▶  metrics                   │
│  admin   ──────▶  metrics                   │
│  payments ─────▶  metrics                   │
│                                              │
│  metrics  ─────▶  (solo framework + pg)     │
│                     NUNCA orders/admin/pay   │
└─────────────────────────────────────────────┘
```

Reglas que garantizan extracción:
- **MetricRecord** solo depende de `Entity` del framework
- **MetricRepository** solo depende de `PgCrudRepository`
- **MetricsCollector** no importa de otros módulos — recibe datos ya construidos
- Las **factory methods** en MetricRecord reciben tipos simples (string, number), no entidades externas

### Simple primero

- Sin EventBus: inyección directa del collector donde se necesita
- Sin API REST: solo comando `@admin metrics` por WhatsApp
- Sin dashboard visual: texto formateado para WhatsApp
- La tabla la crea automáticamente `PgCrudRepository`

## Métricas

| Tipo | Cuándo se registra | Datos clave |
|------|-------------------|-------------|
| `conversation_closed` | ConfirmOrder exitoso | orderId, total, itemCount |
| `conversation_abandoned` | Cron detecta inactividad | lastActivityAt, lastState, cartValue |
| `conversation_with_human` | Admin consulta orden activa | adminPhone, reason |
| `order_created` | ConfirmOrder exitoso | orderId, total, itemCount, serviceMode |
| `payment_completed` | Webhook Bold aprueba | customerId, amount, provider |

### Por qué `conversation_closed` ≠ `order_created`

Ambas se registran en el mismo momento (confirmOrder) pero miden cosas distintas:
- **conversation_closed** = la conversación terminó en venta (eficiencia del bot)
- **order_created** = volumen de órdenes (negocio)

Esto permite calcular:
- **Tasa de conversión** = closed / (closed + abandoned)
- **Ticket promedio** = revenue / orders

## Puntos de Integración

```
┌────────────────────────────────────────────────────────────┐
│                    Flujo de datos                           │
│                                                             │
│  1. Customer → WhatsApp → SalesAssistantModule             │
│     confirmOrder()                                          │
│       ├──► trackConversationClosed(customerId, order)       │
│       └──► trackOrderCreated(customerId, order)             │
│                                                             │
│  2. Customer → Bold → Webhook → BoldWebhookService         │
│     handle() → markOrderAsPaid()                            │
│       └──► trackPaymentCompleted(orderId, order.total)      │
│                                                             │
│  3. Admin → @admin order <id> detail → AdminCommandService │
│     orderCommand()                                          │
│       └──► trackConversationWithHuman(customerId, admin)    │
│                                                             │
│  4. Cron (cada 5 min) → ConversationInactivityCron          │
│     detecta inactividad > 15 min                            │
│       └──► trackConversationAbandoned(customerId, ctx)      │
│                                                             │
└────────────────────────────────────────────────────────────┘
```

### 1. SalesAssistantModule → confirmOrder

```typescript
// SalesAssistantModule.ts
async confirmOrder(request: ConfirmOrderRequest) {
  const customer = await this.resolveCustomer()
  const order = await this.cartService.confirmCart(...)

  await this.notificationService.notifyOrderConfirmed(order)
  await this.notificationService.notifyNewOrder(order)

  // ← Metrics: dos registros simultáneos
  await this.metricsCollector.trackConversationClosed(customer.id, order)
  await this.metricsCollector.trackOrderCreated(customer.id, order)

  return { ... }
}
```

### 2. BoldWebhookService → payment completed

```typescript
// BoldWebhookService.ts
if (outcome === BOLD_WEBHOOK_OUTCOME.APPROVED) {
  const order = await this.orderService.markOrderAsPaid(payload.payment_id)

  // ← Metrics: pago confirmado
  await this.metricsCollector.trackPaymentCompleted(order.id, order.total, order.customerId, 'bold')

  return { ... }
}
```

### 3. AdminCommandService → escalamiento

```typescript
// AdminCommandService.ts
private async orderCommand(args: string[], senderId?: string): Promise<string> {
  const order = await this.orderService.getOrder(orderId)

  // ← Metrics: admin revisando orden activa
  await this.metricsCollector.trackConversationWithHuman(
    order.customerId,
    senderId || 'unknown',
    'admin order detail',
  )

  return buildOrderDetailMessage(order)
}
```

### 4. ConversationInactivityCron → abandono

```
┌─────────────────────────────────────────────────────┐
│  ConversationInactivityCron                         │
│                                                     │
│  Trigger: cada 5 min (configurable)                │
│  Threshold: 15 min sin actividad (configurable)     │
│                                                     │
│  Algoritmo:                                         │
│  1. Buscar métricas de últimas 2 horas             │
│  2. Agrupar por customerId                         │
│  3. Para cada customer:                            │
│     a. Último evento > threshold?                  │
│     b. Tiene conversation_closed u order_created?  │
│     c. Ya fue marked abandoned en esta ventana?    │
│     d. Si a=true, b=false, c=false → abandonado    │
│                                                     │
│  Configuración:                                     │
│  METRICS_INACTIVITY_THRESHOLD_MINUTES=15           │
│  (cron interval se calcula como threshold / 3)     │
└─────────────────────────────────────────────────────┘
```

## Comando @admin metrics

```
@admin metrics           → Resumen de hoy
@admin metrics today     → Resumen de hoy
@admin metrics yesterday → Resumen de ayer
@admin metrics week      → Últimos 7 días
```

Output:
```
📊 Métricas de Hoy (10 Abr)

Conversaciones cerradas:    23 ✓
Conversaciones con humano:   3 🤝
Conversaciones abandonadas:  5 ✗
Órdenes creadas:             23 📦
Pagos completados:           18 💰
Revenue total:               $45.200
Ticket promedio:             $1.965
Tasa de conversión:          82%
```

## Persistencia

### Esquema de base de datos

La tabla `order_bot_metrics.data` la crea automáticamente `PgCrudRepository`:

```
order_bot_metrics.data
├── id         UUID (PK)
├── data       JSONB
│   ├── _type        'metric'
│   ├── metricType   'conversation_closed' | 'conversation_abandoned' | ...
│   ├── customerId   string
│   ├── orderId      string | null
│   ├── timestamp    ISO string
│   └── metadata     Record<string, unknown>  ← flexible por tipo
├── created_at TIMESTAMP
└── updated_at TIMESTAMP
```

### Metadata por tipo

```typescript
// conversation_closed
{ total: 15000, itemCount: 3 }

// conversation_abandoned
{ lastActivityAt: '2024-04-10T14:30:00Z', lastState: 'cart', cartValue: 10000 }

// conversation_with_human
{ adminPhone: '+573009999999', reason: 'admin order detail' }

// order_created
{ total: 15000, itemCount: 3, serviceMode: 'delivery' }

// payment_completed
{ amount: 15000, provider: 'bold' }
```

### `customerId` en `payment_completed`

El `customerId` en `payment_completed` es el número de WhatsApp del customer (ej: `+573001234567`). Se obtiene del orden que devuelve `markOrderAsPaid()`, no del payload de Bold. Esto permite:
- Correlacionar pagos con conversaciones del mismo customer
- Detectar abandonos que terminaron en pago
- Calcular métricas por customer sin joins externos

### Query de agregación

`MetricRepository.getAggregation()` usa SQL con `FILTER` para eficiencia:

```sql
SELECT
  COUNT(*) FILTER (WHERE data->>'metricType' = 'conversation_closed') as total_closed,
  COUNT(*) FILTER (WHERE data->>'metricType' = 'conversation_abandoned') as total_abandoned,
  COUNT(*) FILTER (WHERE data->>'metricType' = 'conversation_with_human') as total_with_human,
  COUNT(*) FILTER (WHERE data->>'metricType' = 'order_created') as total_orders,
  COUNT(*) FILTER (WHERE data->>'metricType' = 'payment_completed') as total_payments,
  COALESCE(SUM(CASE WHEN data->>'metricType' = 'conversation_closed'
    THEN (data->'metadata'->>'total')::numeric ELSE 0 END), 0) as total_revenue
FROM order_bot_metrics.data
WHERE (data->>'_type') = 'metric'
  AND (data->>'timestamp') >= $1
  AND (data->>'timestamp') < $2
```

## Decisiones de Diseño

### Por qué no EventBus

El EventBus existe como interfaces en `events.ts` pero nunca se implementó. Implementarlo solo para métricas sería over-engineering. La inyección directa del `MetricsCollector` es:

- Más simple: una línea de código donde se necesita
- Más fácil de entender: la dependencia es explícita en el constructor
- Igual de extractable: el Collector no importa de los módulos que lo usan

Cuando haya un EventBus real, migrar es trivial:
```typescript
// Antes
await this.metricsCollector.trackConversationClosed(customerId, order)

// Después (con EventBus)
await this.eventBus.publish(EventFactory.createOrderCreatedEvent({ ... }))
// MetricsCollector se suscribe al evento
```

### Por qué factory methods en MetricRecord

Las factory methods encapsulan la creación de métricas con la estructura correcta:

```typescript
// Mal: crear manualmente es propenso a errores
await this.repo.create(new MetricRecord({
  _type: 'metric',
  metricType: 'conversation_closed',  // typo posible
  customerId,
  orderId: order.id,
  timestamp: new Date().toISOString(),
  metadata: { total: order.total },   // ¿itemCount? fácil olvidar
}))

// Bien: factory garantiza estructura
await this.repo.create(MetricRecord.conversationClosed(customerId, order.id, order.total, order.getItemCount()))
```

### Por qué métricas de abandono por cron y no por evento

No hay un "momento" en que una conversación se abandona — es la ausencia de actividad. El cron es la forma más simple de detectarlo:

1. No requiere que otros módulos notifiquen "el usuario se fue"
2. Es idempotente: si ya está marked, skip
3. Configurando: el threshold es variable de entorno

### Por qué conversation_with_human se trackea en order detail

El admin puede usar `@admin` para muchas cosas (productos, métricas, órdenes). Solo trackeamos "con humano" cuando el admin interactúa con una orden específica de un customer, porque ahí es donde realmente interviene en una conversación del bot.

## Variables de Entorno

| Variable | Default | Descripción |
|----------|---------|-------------|
| `METRICS_INACTIVITY_THRESHOLD_MINUTES` | `15` | Minutos sin actividad para considerar abandono |

El cron interval se calcula automáticamente como `threshold / 3` (cada 5 min con default de 15).

## Tests

```
src/modules/metrics/domain/MetricRecord.unit.test.ts      ← 5 factories
src/modules/metrics/application/MetricsCollector.unit.test.ts  ← 6 track methods
src/modules/metrics/application/MetricsQueryService.unit.test.ts ← 3 scenarios
src/modules/metrics/application/MetricsFormatter.unit.test.ts    ← 5 formatting cases
```

Todos los tests usan mocks — no requieren base de datos.

## Extracción a Otra Aplicación

Para extraer el módulo:

```
1. Copiar src/modules/metrics/ al nuevo repo
2. Implementar MetricRepository con su Pool de PG
3. MetricsCollector expone REST API o gRPC en vez de inyección directa
4. Los eventos llegan via webhook, queue o polling
5. Sin cambios en domain/Application
```

El módulo no tiene dependencias circulares — todo fluye hacia adentro.
