# Admin Module

Módulo de comandos de administración para el bot. Permite a administradores autorizados gestionar productos, órdenes, pagos y métricas directamente por WhatsApp.

## Autorización

Solo los números configurados en `ADMIN_PHONE_NUMBERS` pueden ejecutar comandos.

```
ADMIN_PHONE_NUMBERS=+573001112233,+573009998877
```

## Comandos

Todos los comandos usan el prefijo `@admin`. El formato es case-insensitive.

### Generales

| Comando | Descripción | Ejemplo |
|---------|-------------|---------|
| `@admin help` | Lista todos los comandos disponibles | `@admin help` |
| `@admin ?` | Alias de help | `@admin ?` |

### Productos

| Comando | Descripción | Ejemplo |
|---------|-------------|---------|
| `@admin products` | Lista todos los productos (activos e inactivos) | `@admin products` |
| `@admin update-price <id> --price=<pesos>` | Actualiza el precio base de un producto | `@admin update-price prod-1 --price=12500` |
| `@admin disable-product <id>` | Desactiva un producto | `@admin disable-product prod-1` |
| `@admin enable-product <id>` | Activa un producto | `@admin enable-product prod-1` |

### Órdenes

| Comando | Descripción | Ejemplo |
|---------|-------------|---------|
| `@admin orders --today` | Lista las órdenes de hoy | `@admin orders --today` |
| `@admin order <orderId>` | Detalle de una orden | `@admin order order-1` |
| `@admin order <orderId> detail` | Igual que el anterior | `@admin order order-1 detail` |
| `@admin order <orderId> status` | Estado actual de la orden | `@admin order order-1 status` |
| `@admin order <orderId> status <status>` | Cambia el estado de la orden | `@admin order order-1 status preparing` |

Estados válidos: `preparing`, `ready`, `in_transit`, `delivered`, `cancelled`

### Métricas

| Comando | Descripción | Ejemplo |
|---------|-------------|---------|
| `@admin metrics` | Métricas de hoy | `@admin metrics` |
| `@admin metrics today` | Métricas de hoy | `@admin metrics today` |
| `@admin metrics yesterday` | Métricas de ayer | `@admin metrics yesterday` |
| `@admin metrics week` | Métricas de los últimos 7 días | `@admin metrics week` |

Output ejemplo:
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

### Pagos manuales (solo `PAYMENT_PROVIDER=manual`)

| Comando | Descripción | Ejemplo |
|---------|-------------|---------|
| `@admin order <orderId> view-screenshot` | Ver comprobante de pago | `@admin order order-1 view-screenshot` |
| `@admin order <orderId> validate-payment` | Validar pago manual | `@admin order order-1 validate-payment` |
| `@admin order <orderId> reject-payment <razón>` | Rechazar pago manual | `@admin order order-1 reject-payment monto incorrecto` |
| `@admin pending-payments` | Lista pagos pendientes de validación | `@admin pending-payments` |
| `@admin payment <paymentId> details` | Detalle de un pago | `@admin payment pay-1 details` |

## Flujo de una orden

```
cart → awaiting_deposit → pending_payment → paid → preparing → ready → in_transit → delivered
  ↓         ↓                  ↓              ↓         ↓          ↓
cancelled  cancelled         cancelled    cancelled  cancelled  cancelled
           expired            expired
```

Comandos de estado que puede ejecutar un admin:

```
@admin order <id> status preparing    paid → preparing
@admin order <id> status ready        preparing → ready
@admin order <id> status in_transit   ready → in_transit (no pickup)
@admin order <id> status delivered    ready → delivered | in_transit → delivered
@admin order <id> status cancelled    cualquier estado no terminal
```

## Estructura del módulo

```
src/modules/admin/
├── application/
│   ├── AdminAuthorization.ts       ← Verifica número del admin
│   ├── AdminCommandParser.ts       ← Parsea @admin <command> [args]
│   ├── AdminCommandService.ts      ← Orquestador de comandos
│   ├── AdminConfig.ts              ← Lee ADMIN_PHONE_NUMBERS
│   └── AdminMessageFormatter.ts    ← Formatea respuestas WhatsApp
└── index.ts
```

## Agregar un nuevo comando

1. **Parser**: no necesita cambios si usa el formato `@admin <word> [args]`
2. **AdminCommandService**: agregar case en el switch del `handle()`
3. **AdminMessageFormatter**: agregar al `buildAdminHelpMessage()`
4. **Test**: agregar caso en `AdminCommandService.unit.test.ts`

```typescript
// En AdminCommandService.ts
switch (command.command) {
  // ... existentes
  case 'mi-comando':
    return await this.miComandoHandler(command.args)
}
```
