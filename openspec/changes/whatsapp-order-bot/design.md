# Diseño Técnico: Bot de Ventas de Productos por WhatsApp

## Objetivo

Diseñar un bot de WhatsApp para vender productos físicos de punta a punta: mostrar catálogo, armar pedidos, cobrar con Bold, validar el pago por webhook y mantener seguimiento operacional de la venta.

## Arquitectura Modular

El sistema se organiza por capacidades de negocio. Cada módulo conserva su domain, application e infrastructure.

```text
src/
├── modules/
│   ├── catalog/
│   │   ├── domain/
│   │   ├── application/
│   │   ├── infrastructure/
│   │   └── index.ts
│   ├── orders/
│   │   ├── domain/
│   │   ├── application/
│   │   ├── infrastructure/
│   │   └── index.ts
│   ├── payments/
│   │   ├── domain/
│   │   ├── application/
│   │   ├── infrastructure/
│   │   └── index.ts
│   ├── customers/
│   ├── notifications/
│   ├── admin/
│   ├── scheduling/
│   ├── media/
│   └── shared/
├── mindsets/
│   └── MyMindset.ts
├── controllers/
│   ├── MyChatController.ts   # cmd: pruebas locales
│   └── ProdWhatsAppController.ts # whatsapp: producción
└── run.ts
```

## Flujos Principales

### Flujo de venta

```text
Cliente WhatsApp
  -> Bot muestra catálogo
  -> Cliente elige productos y modificadores
  -> Bot arma carrito y confirma pedido
  -> Bot crea link Bold
  -> Cliente paga
  -> Bold notifica webhook
  -> Bot confirma pago y avanza la venta
```

### Flujo de operación

```text
Admin WhatsApp
  -> comandos @admin
  -> gestión de productos, pedidos y disponibilidad
  -> notificaciones al dueño
```

### Canales de entrada

```text
BOT_CHANNEL=whatsapp
  -> ProdWhatsAppController

BOT_CHANNEL=cmd
  -> MyChatController
```

La lógica de negocio debe vivir en servicios compartidos. Los controladores solo adaptan el canal de entrada.

## Dominios

### Catalog

Responsable de productos, categorías, modificadores, disponibilidad e imagen.

```typescript
interface Product {
  id: string
  name: string
  description: string
  basePrice: number
  imageUrl?: string
  categoryId?: string
  isAvailable: boolean
  modifierGroups: ModifierGroup[]
}
```

### Orders

Responsable del carrito, la confirmación de pedido, el estado de la orden y el snapshot del producto al momento de comprar.

```typescript
enum OrderStatus {
  CART = 'cart',
  PENDING_PAYMENT = 'pending_payment',
  PAID = 'paid',
  PREPARING = 'preparing',
  READY = 'ready',
  IN_TRANSIT = 'in_transit',
  DELIVERED = 'delivered',
  CANCELLED = 'cancelled',
  EXPIRED = 'expired',
}
```

### Payments

Responsable de crear links Bold, persistir el estado del pago y reconciliar estados del webhook.

```typescript
enum PaymentStatus {
  PENDING = 'pending',
  COMPLETED = 'completed',
  FAILED = 'failed',
  EXPIRED = 'expired',
  REFUNDED = 'refunded',
}
```

### Customers

Responsable de identificar al cliente por número WhatsApp, guardar nombre y dirección por defecto.

### Notifications

Responsable de avisos al cliente y al dueño por WhatsApp:
- pedido creado
- link de pago enviado
- pago aprobado
- pago fallido o expirado
- cambio de estado de pedido

### Admin

Responsable de comandos tipo `@admin` para productos, pedidos y apoyo operativo.

### Scheduling

Responsable de horarios de apertura y mensajes de negocio cerrado.

### Media

Responsable de imágenes de productos y su almacenamiento.

### Shared

Tipos comunes, errores de dominio, eventos e infraestructura compartida.

## Estado de la Venta

```text
CART -> PENDING_PAYMENT -> PAID -> PREPARING -> READY -> IN_TRANSIT -> DELIVERED
   \-> CANCELLED
   \-> EXPIRED
```

La orden se mantiene editable solo en `CART`.  
Una vez confirmada, pasa a `PENDING_PAYMENT`.  
La validación del pago solo ocurre por webhook de Bold.

## Integración con Bold

### BoldClient

Capacidades mínimas:
- crear link de pago
- consultar métodos de pago
- consultar detalle del link
- verificar firma de webhook

### Webhook

El backend recibe eventos de Bold por HTTP.
No hay checkout web propio.

Flujo:
1. Bold envía evento.
2. El backend valida la firma `x-bold-signature`.
3. Se actualiza `Payment`.
4. Se notifica a `OrderService` o al flujo de negocio.
5. Se envía confirmación por WhatsApp.

## Conversación y Mindset

El mindset debe actuar como asistente de ventas:

- usa español
- usa trato respetuoso
- confirma datos antes de cerrar
- guía el armado del pedido
- no inventa disponibilidad
- no cierra ventas sin pago validado

```text
FLUJO CONVERSACIONAL
1. saludo
2. mostrar productos / categorías
3. capturar selección
4. calcular total
5. confirmar pedido
6. enviar link de pago
7. validar pago
8. cerrar la venta
```

## Base de Datos

La base de datos soporta:
- productos
- categorías
- clientes
- órdenes
- items de orden
- pagos
- configuración del negocio

Los snapshots son importantes para no perder el precio o la descripción original del producto al momento de comprar.

## Seguridad

1. Verificación de firma de Bold
2. Validación de entradas del usuario
3. Idempotencia en webhooks
4. Logs sin información sensible de pago
5. Manejo de expiración de links

## Escalabilidad

- servicio stateless
- PostgreSQL para persistencia
- WhatsApp como interfaz principal
- webhooks asíncronos

## Testing Strategy

1. Unit tests para dominio y reglas de negocio
2. Integration tests para repositorios y Bold sandbox
3. E2E para el flujo completo de venta
4. QA manual por WhatsApp real

## Consideraciones de alcance

El bot está orientado a vender productos físicos.  
El pago es una parte del flujo, no el producto completo.

El MVP debe incluir:
- catálogo
- carrito
- pedido
- pago
- webhook
- notificación

Las capacidades de admin, horario, media y mejoras operativas se mantienen dentro del mismo producto, pero pueden entregarse por fases.
