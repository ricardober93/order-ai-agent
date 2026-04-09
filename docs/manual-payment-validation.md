# Manual Payment Validation - Arquitectura

## Overview

Sistema de validación manual de pagos mediante screenshot enviado por el cliente, con aprobación del administrador.

## Configuración

### Variables de Entorno

```bash
# Payment provider (mutuamente excluyentes)
PAYMENT_PROVIDER=manual    # bold | manual

# Recordatorios al admin (solo cuando PAYMENT_PROVIDER=manual)
ADMIN_PAYMENT_REMINDER_MINUTES=30    # Default: 30 min

# Expiración de pago (solo cuando PAYMENT_PROVIDER=manual)
ADMIN_PAYMENT_EXPIRATION_HOURS=24    # Default: 24 horas (1 día)
```

## Flujo

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                        FLUJO: PAGO MANUAL                                    │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│   Cliente              Bot/SalesAssistant           Admin                   │
│    │                        │                         │                     │
│    ├─ "Te envío el ───────▶│                         │                     │
│    │   screenshot del      │                         │                     │
│    │   pago de 50mil"      │                         │                     │
│    │   + imagen            │                         │                     │
│    │                        │                         │                     │
│    │                        ├─ Tool:                 │                     │
│    │                        │   processPayment       │                     │
│    │                        │   Screenshot()         │                     │
│    │                        │         │              │                     │
│    │                        │         ▼              │                     │
│    │                        │   1. Verifica          │                     │
│    │                        │      PAYMENT_PROVIDER  │                     │
│    │                        │      = manual          │                     │
│    │                        │                         │                     │
│    │                        │   2. Busca pedido       │                     │
│    │                        │      en estado          │                     │
│    │                        │      pending_payment    │                     │
│    │                        │      o awaiting_deposit │                     │
│    │                        │                         │                     │
│    │                        │   3. Guarda screenshot  │                     │
│    │                        │      → Payment.status   │                     │
│    │                        │        = AWAITING_      │                     │
│    │                        │        VALIDATION       │                     │
│    │                        │                         │                     │
│    │                        ├─ Notifica ────────────▶│ "Screenshot        │
│    │                        │   (admin)                 recibido"          │
│    │                        │                         │ + datos cliente    │
│    │                        │                         │ + screenshot URL   │
│    │                        │                         │                     │
│    │◀────── "Recibimos ────│                         │                     │
│    │       tu pago..."      │                         │                     │
│    │                        │                         │                     │
│    │                        │   [30 min]              │                     │
│    │                        ├─ Recordatorio ────────▶│                     │
│    │                        │   (si no responde)      │                     │
│    │                        │                         │                     │
│    │                        │◀── @admin order X ──────│                     │
│    │                        │     validate-payment    │                     │
│    │                        │                         │                     │
│    │                        ├─ Mark payment:         │                     │
│    │                        │   COMPLETED             │                     │
│    │                        │   Mark order: PAID     │                     │
│    │                        │                         │                     │
│    │◀── "Pago ───────────────────────────────────────│                     │
│    │       confirmado!"     │                         │                     │
│    │                        │                         │                     │
└─────────────────────────────────────────────────────────────────────────────┘
```

## Comandos Admin

Solo disponibles cuando `PAYMENT_PROVIDER=manual`:

| Comando                                    | Descripción                           |
| ------------------------------------------ | ------------------------------------- |
| `@admin order <id> view-screenshot`        | Ver imagen del screenshot             |
| `@admin order <id> validate-payment`       | Aprobar pago manual                   |
| `@admin order <id> reject-payment <razón>` | Rechazar pago con razón               |
| `@admin pending-payments`                  | Listar pagos pendientes de validación |
| `@admin payment <id> details`              | Ver detalles + historial del pago     |

## Estados del Pago

```
┌─────────────────────────────────────────────────────────────────┐
│                    ESTADOS: PAYMENT                             │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│   PENDING ─────────▶ AWAITING_VALIDATION ─────────▶ COMPLETED  │
│       │                       │                        │        │
│       │                       │                        │        │
│       │                       ▼                        │        │
│       │                  (rechazado) ──────▶ FAILED   │        │
│       │                                            │        │
│       │                       │                        │        │
│       │                       ▼                        │        │
│       └─────────────▶ EXPIRED (24h sin validar) ─────┘        │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

## Recordatorios y Expiración

| Evento               | Condición              | Acción                              |
| -------------------- | ---------------------- | ----------------------------------- |
| Primer recordatorio  | > 30 min sin validar   | Notificar admin                     |
| Segundo recordatorio | > 60 min sin validar   | Notificar admin                     |
| Tercer recordatorio  | > 90 min sin validar   | No más recordatorios                |
| Expiración           | > 24 horas sin validar | Cancelar pedido + notificar cliente |

## Tool del Módulo

```typescript
// SalesAssistantModule.ts
class PaymentScreenshotRequest {
  imageUrl: string        // URL de la imagen
  paymentDescription?: string  // "50mil, transferencia #12345"
}

async processPaymentScreenshot(request: PaymentScreenshotRequest) {
  // Valida:
  // 1. PAYMENT_PROVIDER=manual
  // 2. Cliente tiene pedido en pending_payment o awaiting_deposit
  // 3. Guarda screenshot
  // 4. Notifica al admin
  // 5. Responde al cliente
}
```

## Entidades

### Payment Entity (extensiones)

```typescript
interface IPaymentData {
  provider: 'bold' | 'manual' // Proveedor de pago
  screenshotUrl?: string // URL del screenshot
  validationMethod?: 'manual' | 'bold' | 'screenshot'
  validatedBy?: string // Admin que validó
  validatedAt?: string // Fecha de validación
  rejectionReason?: string // Razón del rechazo
  reminderCount?: number // Cantidad de recordatorios enviados
  lastReminderSentAt?: string // Último recordatorio
  validationHistory?: ValidationRecord[] // Historial para auditoría
}
```

### ValidationRecord

```typescript
interface ValidationRecord {
  id: string
  action: 'screenshot_received' | 'validated' | 'rejected'
  screenshotUrl?: string
  performedBy?: string
  performedAt: string
  reason?: string
}
```

## Notificaciones

| Notificación                      | Destinatario | Trigger                  |
| --------------------------------- | ------------ | ------------------------ |
| `notifyPaymentScreenshotReceived` | Admin        | Cliente envía screenshot |
| `notifyPaymentValidated`          | Cliente      | Admin aprueba pago       |
| `notifyPaymentRejected`           | Cliente      | Admin rechaza pago       |
| `notifyAdminPaymentReminder`      | Admin        | Recordatorio automático  |
| `notifyAdminPaymentApproved`      | Admin        | Pago aprobado            |
| `notifyPaymentExpiredManual`      | Cliente      | Expiración por tiempo    |

## Base de Datos

### Columnas a agregar en `payments`

```sql
ALTER TABLE payments ADD COLUMN provider VARCHAR(20) DEFAULT 'bold';
ALTER TABLE payments ADD COLUMN screenshot_url TEXT;
ALTER TABLE payments ADD COLUMN validation_method VARCHAR(20);
ALTER TABLE payments ADD COLUMN validated_by VARCHAR(50);
ALTER TABLE payments ADD COLUMN validated_at TIMESTAMP;
ALTER TABLE payments ADD COLUMN rejection_reason TEXT;
ALTER TABLE payments ADD COLUMN reminder_count INTEGER DEFAULT 0;
ALTER TABLE payments ADD COLUMN last_reminder_sent_at TIMESTAMP;
```

### Tabla de historial (opcional - ya incluido en validationHistory JSON)

```sql
CREATE TABLE payment_validations (
  id UUID PRIMARY KEY,
  payment_id UUID REFERENCES payments(id),
  action VARCHAR(30) NOT NULL,
  screenshot_url TEXT,
  performed_by VARCHAR(50),
  performed_at TIMESTAMP NOT NULL,
  reason TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);
```

## Decisiones de Diseño

1. **Mutuamente excluyentes**: `PAYMENT_PROVIDER=bold` o `manual`. No pueden estar activos ambos.
2. **Historial en JSON**: El `validationHistory` se guarda en la columna JSON del payment. No requiere tabla separada para MVP.
3. **Screenshot como contexto**: El bot mantiene contexto de la imagen para entender la conversación.
4. **Admin siempre con screenshot**: No se puede validar un pago sin tener screenshot asociado.
5. **3 recordatorios max**: Después de 3, no se envía más recordatorio pero el pago sigue activo hasta expirar (24h).
