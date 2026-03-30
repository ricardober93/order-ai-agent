# Diseño Técnico: WhatsApp Order Bot

## Arquitectura Modular

Cada módulo es autocontenido con su propio domain, application e infrastructure.

```
src/
├── modules/
│   ├── catalog/
│   │   ├── domain/
│   │   │   ├── Product.ts
│   │   │   ├── Category.ts
│   │   │   ├── Modifier.ts
│   │   │   └── ModifierGroup.ts
│   │   ├── application/
│   │   │   ├── ProductService.ts
│   │   │   └── CategoryService.ts
│   │   ├── infrastructure/
│   │   │   ├── ProductRepository.ts
│   │   │   └── PostgresProductRepository.ts
│   │   └── index.ts
│   ├── orders/
│   │   ├── domain/
│   │   │   ├── Order.ts
│   │   │   ├── OrderItem.ts
│   │   │   └── OrderStateMachine.ts
│   │   ├── application/
│   │   │   ├── OrderService.ts
│   │   │   └── CartService.ts
│   │   └── infrastructure/
│   │       ├── OrderRepository.ts
│   │       └── PostgresOrderRepository.ts
│   ├── payments/
│   │   ├── domain/
│   │   │   └── Payment.ts
│   │   ├── application/
│   │   │   └── PaymentService.ts
│   │   └── infrastructure/
│   │       ├── BoldGateway.ts
│   │       └── BoldWebhookHandler.ts
│   ├── customers/
│   ├── delivery/
│   ├── notifications/
│   ├── admin/
│   ├── scheduling/
│   └── media/
├── mindsets/
│   └── BuenMozoMindset.ts
├── shared/
│   ├── types.ts
│   ├── errors.ts
│   └── events.ts
└── run.ts
```

## Domain Model

### Product
```typescript
interface Product {
  id: string
  name: string
  description: string
  basePrice: number // en centavos/pesos enteros
  imageUrl?: string
  categoryId: string
  isAvailable: boolean
  modifierGroups: ModifierGroup[]
  createdAt: Date
  updatedAt: Date
}

interface ModifierGroup {
  id: string
  name: string // "Tamaño", "Extras", "Sin..."
  description?: string
  required: boolean
  multiSelect: boolean
  minSelect?: number
  maxSelect?: number
  modifiers: Modifier[]
}

interface Modifier {
  id: string
  name: string
  description?: string
  priceAdjustment: number // puede ser negativo
  type: ModifierType
}

enum ModifierType {
  ADD = 'add',        // Agregar extra (+$X)
  REMOVE = 'remove',  // Quitar ingrediente ($0)
  REPLACE = 'replace', // Cambiar opción base (ej: tamaño)
  SIZE = 'size',      // Específico para tamaños
}
```

### Order
```typescript
interface Order {
  id: string
  customerId: string
  items: OrderItem[]
  status: OrderStatus
  total: number
  deliveryAddress: string
  deliveryFee: number
  payment: Payment
  notes?: string
  createdAt: Date
  updatedAt: Date
  expiresAt?: Date // para pagos pendientes
}

interface OrderItem {
  id: string
  productSnapshot: ProductSnapshot // snapshot al momento del pedido
  quantity: number
  selectedModifiers: SelectedModifier[]
  notes?: string
  unitPrice: number // calculado con modificadores
  subtotal: number   // unitPrice * quantity
}

interface ProductSnapshot {
  id: string
  name: string
  description: string
  basePrice: number
  imageUrl?: string
}

interface SelectedModifier {
  groupName: string
  modifierId: string
  modifierName: string
  priceAdjustment: number
}

enum OrderStatus {
  CART = 'cart',                    // En construcción
  PENDING_PAYMENT = 'pending_payment', // Esperando pago
  PAID = 'paid',                    // Pago confirmado
  PREPARING = 'preparing',          // En preparación
  READY = 'ready',                  // Listo para entrega
  IN_TRANSIT = 'in_transit',        // En camino
  DELIVERED = 'delivered',          // Entregado
  CANCELLED = 'cancelled',          // Cancelado
  EXPIRED = 'expired',              // Pago expirado
}
```

### Payment
```typescript
interface Payment {
  id: string
  orderId: string
  provider: 'bold'
  providerPaymentId?: string // ID de Bold
  amount: number
  currency: 'COP'
  status: PaymentStatus
  checkoutUrl?: string
  paidAt?: Date
  expiresAt?: Date
  metadata?: Record<string, unknown>
}

enum PaymentStatus {
  PENDING = 'pending',
  COMPLETED = 'completed',
  FAILED = 'failed',
  EXPIRED = 'expired',
  REFUNDED = 'refunded',
}
```

### Customer
```typescript
interface Customer {
  id: string
  phoneNumber: string // formato internacional +57...
  name?: string
  defaultAddress?: string
  createdAt: Date
  updatedAt: Date
}
```

## State Machine de Pedidos

```
                    ┌─────────────┐
         ┌─────────▶│    CART     │◀─────────┐
         │          └──────┬──────┘          │
         │                 │ confirm          │
         │                 ▼                  │
         │          ┌─────────────┐          │
         │          │   PENDING   │          │
         │          │   PAYMENT   │          │
         │          └──────┬──────┘          │
    cancel│                 │               │add item
         │     ┌───────────┼───────────┐   │
         │     │           │           │   │
         │     ▼           ▼           ▼   │
         │  ┌───────┐   ┌───────┐   ┌───────┐
         └──│EXPIRED│   │ PAID  │   │FAILED │
            └───┬───┘   └───┬───┘   └───────┘
                │           │
                │           ▼
                │      ┌───────────┐
                └─────▶│PREPARING  │
                       └─────┬─────┘
                             │
                             ▼
                       ┌───────────┐
                       │   READY   │
                       └─────┬─────┘
                             │
                             ▼
                       ┌───────────┐
                       │IN_TRANSIT │
                       └─────┬─────┘
                             │
                             ▼
                       ┌───────────┐
                       │ DELIVERED │
                       └───────────┘

CANCELLED puede llegar desde: CART, PENDING_PAYMENT, PAID
```

## Integración Bold

### BoldGateway
```typescript
interface BoldGateway {
  createPaymentLink(params: {
    amount: number
    description: string
    reference: string
    expiresIn: number // segundos
  }): Promise<{ checkoutUrl: string; paymentId: string }>

  verifyWebhook(payload: unknown, signature: string): boolean
}
```

### Webhook Payload
```typescript
interface BoldWebhookPayload {
  type: 'payment.created' | 'payment.updated' | 'payment.completed' | 'payment.failed'
  data: {
    payment_id: string
    reference: string
    status: 'pending' | 'completed' | 'failed' | 'expired'
    amount: number
    currency: string
    created_at: string
    updated_at: string
  }
}
```

## Mindset "Buen Mozo"

```typescript
@mindset()
export class BuenMozoMindset implements IMindset {
  async identity(): Promise<IMindsetIdentity> {
    return {
      name: this.config.botName || 'Asistente',
      language: 'Español',
      personality: 'amable, eficiente, conocedor, respetuoso'
    }
  }

  async context(): Promise<string> {
    return `
      Eres un asistente de ventas amigable y eficiente.
      Trabajas en ${this.config.businessName}, un negocio de ${this.config.businessType}.

      COMPORTAMIENTO:
      - Usas "usted" con los clientes (respeto colombiano)
      - Eres cálido pero no invasivo
      - Confirmas TODO antes de proceder
      - Usas emojis naturales pero no excesivos

      CATÁLOGO: ${this.getCatalogSummary()}
      HORARIOS: ${this.getScheduleSummary()}
    `
  }

  async workflow(): Promise<string> {
    return `
      FLUJO DE VENTA:

      1. SALUDO
         - Bienvenida cálida
         - Mencionar promociones si existen

      2. TOMA DE PEDIDO
         - Escuchar pedido del cliente
         - Para CADA producto:
           * Confirmar nombre exacto
           * Preguntar cantidad
           * Aplicar modificadores disponibles
           * Preguntar notas especiales
         - Repetir pedido completo

      3. TIPO DE SERVICIO
         - Preguntar: "¿Delivery o recoje en local?"
         - Scope 1: Solo delivery

      4. DIRECCIÓN
         - Solicitar dirección completa
         - Confirmar zona de cobertura

      5. CONFIRMACIÓN FINAL
         - Resumen de items con precios
         - Total incluyendo domicilio
         - Tiempo estimado
         - Esperar confirmación explícita (sí/no)

      6. PAGO
         - Generar link de pago
         - Explicar que tiene 30 minutos

      7. CIERRE
         - Agradecer
         - Indicar siguiente paso
    `
  }

  async skills(): Promise<string> {
    return `
      HABILIDADES:
      - Tomar pedidos del catálogo actual
      - Aplicar modificadores y calcular precios
      - Verificar disponibilidad de productos
      - Generar links de pago seguros
      - Consultar estado de pedidos existentes
      - Verificar horarios de atención
      - Sugerir productos complementarios
    `
  }

  async limits(): Promise<string> {
    return `
      LIMITACIONES CRÍTICAS:
      - NO procesas pagos manualmente (solo links de Bold)
      - NO das descuentos sin autorización explícita
      - NO modificas pedidos que ya fueron pagados
      - NO prometes tiempos exactos de entrega (siempre rangos)
      - NO manejas quejas ni devoluciones (derivas a humano)
      - NO confirmas disponibilidad sin verificar stock
      - NO operas fuera de horario de atención
    `
  }
}
```

## Admin Commands

El dueño envía mensajes que empiezan con `@admin`:

```
@admin add-product
→ Bot solicita: nombre, descripción, precio, categoría, imagen
→ Admin responde con datos o envía imagen

@admin list-products [--category=<id>]
→ Bot muestra lista numerada

@admin update-price <product-id> --price=<new-price>

@admin disable-product <product-id>

@admin enable-product <product-id>

@admin orders [--today] [--status=<status>]
→ Lista pedidos con filtros

@admin order <order-id> status
→ Ver estado actual

@admin order <order-id> status <new-status>
→ Actualizar estado (paid → preparing → in_transit → delivered)

@admin set-schedule
→ Configurar horarios de atención
```

## Esquema de Base de Datos

```sql
-- Categories
CREATE TABLE categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    sort_order INT DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Products
CREATE TABLE products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    base_price INT NOT NULL, -- en centavos
    image_url TEXT,
    category_id UUID REFERENCES categories(id),
    is_available BOOLEAN DEFAULT true,
    modifier_groups JSONB DEFAULT '[]',
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Customers
CREATE TABLE customers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    phone_number VARCHAR(20) UNIQUE NOT NULL,
    name VARCHAR(255),
    default_address TEXT,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Orders
CREATE TABLE orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID REFERENCES customers(id),
    status VARCHAR(50) NOT NULL DEFAULT 'cart',
    total INT NOT NULL DEFAULT 0,
    delivery_address TEXT NOT NULL,
    delivery_fee INT DEFAULT 0,
    payment JSONB,
    notes TEXT,
    expires_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Order Items
CREATE TABLE order_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
    product_snapshot JSONB NOT NULL,
    quantity INT NOT NULL DEFAULT 1,
    selected_modifiers JSONB DEFAULT '[]',
    notes TEXT,
    unit_price INT NOT NULL,
    subtotal INT NOT NULL
);

-- Payments
CREATE TABLE payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID REFERENCES orders(id),
    provider VARCHAR(50) NOT NULL DEFAULT 'bold',
    provider_payment_id VARCHAR(255),
    amount INT NOT NULL,
    currency VARCHAR(3) DEFAULT 'COP',
    status VARCHAR(50) NOT NULL DEFAULT 'pending',
    checkout_url TEXT,
    paid_at TIMESTAMP,
    expires_at TIMESTAMP,
    metadata JSONB,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Business Config
CREATE TABLE business_config (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    key VARCHAR(100) UNIQUE NOT NULL,
    value JSONB NOT NULL
);
-- Ej: {key: 'schedule', value: {monday: {open: '08:00', close: '18:00'}, ...}}
-- Ej: {key: 'bot_name', value: 'Pancho'}
-- Ej: {key: 'delivery_fee', value: 3000}
```

## Configuración (.env)

```bash
# Database
DATABASE_URL=postgresql://user:pass@localhost:5432/orderbot

# Wabot / WhatsApp
WABOT_API_KEY=xxx
WABOT_WEBHOOK_SECRET=xxx
ADMIN_PHONE_NUMBER=+573001234567

# Bold Payments
BOLD_API_KEY=sk_live_xxx
BOLD_API_SECRET=sk_secret_xxx
BOLD_MERCHANT_ID=123456789
BOLD_WEBHOOK_SECRET=whsec_xxx
BOLD_SANDBOX=false

# OpenAI (via Wabot)
OPENAI_API_KEY=sk-xxx

# Bot Configuration
BUSINESS_NAME=Panadería La Esperanza
BUSINESS_TYPE=panadería
BOT_NAME=Pancho
DELIVERY_FEE=3000
DEFAULT_DELIVERY_TIME=35
```

## Flujo de Notificaciones

### Al Dueño (Admin)
```
Nuevo pedido #1234 - $45.000
🛒 2 items
📍 Calle 80 #45-30, Bello
⏱️ Pago pendiente

[Link para ver detalles]
```

```
✅ Pedido #1234 PAGADO
💰 $45.000 recibidos
⏱️ Iniciar preparación

@admin order 1234 status preparing
```

### Al Cliente
```
Estado actual de tu pedido #1234:

⏳ RECIBIDO → ✅ PAGADO → 🔥 PREPARANDO → ⏱️ EN CAMINO → ✅ ENTREGADO
                          ↑
                    Aquí vamos

Tiempo estimado: 20 minutos más
```

## Consideraciones de Seguridad

1. **Validación de webhooks**: Verificar firma de Bold
2. **Rate limiting**: Limitar mensajes por número de teléfono
3. **Sanitización**: Validar todas las entradas del usuario
4. **Idempotencia**: Webhooks pueden llegar duplicados
5. **Logs**: No loggear información sensible de pagos

## Escalabilidad

- Stateless: Cada request independiente
- PostgreSQL: Soporta crecimiento
- Wabot: Maneja concurrencia de WhatsApp
- Webhooks: Async processing

## Testing Strategy

1. **Unit tests**: Domain logic, state transitions
2. **Integration tests**: Bold API (sandbox)
3. **E2E tests**: Flujo completo de pedido
4. **Manual QA**: Conversaciones reales en WhatsApp
