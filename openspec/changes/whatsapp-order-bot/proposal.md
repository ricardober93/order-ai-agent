# Propuesta: WhatsApp Order Bot

## Resumen Ejecutivo

Bot de WhatsApp conversacional para que negocios de productos físicos (iniciando con panaderías) en Colombia puedan recibir pedidos, procesar pagos via Bold, y gestionar entregas, todo desde una conversación natural impulsada por AI.

## Problema

Los pequeños negocios en Colombia pierden ventas porque:
- No tienen presencia digital
- Dependen de llamadas telefónicas para tomar pedidos
- No tienen sistema de pagos integrado
- El proceso de pedido es manual y propenso a errores
- No pueden atender fuera de horario

## Solución Propuesta

Un bot de WhatsApp que permite a los clientes:
1. Ver el catálogo de productos con imágenes
2. Armar pedidos conversacionalmente con modificadores
3. Pagar online via Bold
4. Recibir notificaciones de estado
5. Programar pedidos para horario de apertura

## Alcance (Scope 1 - MVP)

### Incluido
- Catálogo de productos con modificadores (ADD, REMOVE, REPLACE, SIZE)
- Toma de pedidos conversacional via AI
- Pagos online via Bold API
- Delivery únicamente
- Notificaciones al dueño via WhatsApp
- Admin commands para gestión de productos
- Horarios de atención configurables
- State machine completo de pedidos

### Excluido (Scope 2)
- Recoger en local
- Panel de admin web
- Múltiples admins
- Reportes y analytics
- Integración con inventario
- Programación de pedidos recurrentes

## Arquitectura General

```
┌─────────────────────────────────────────────────────────────────┐
│                        MODULES                                   │
├─────────────────────────────────────────────────────────────────┤
│  catalog/      → Productos, categorías, modificadores          │
│  orders/       → Pedidos, items, state machine, carrito        │
│  payments/     → Integración Bold, webhooks, links           │
│  customers/    → Clientes, direcciones                         │
│  delivery/     → Gestión de domicilios                         │
│  notifications/→ Notificaciones al dueño                       │
│  admin/        → Commands para gestión                         │
│  scheduling/   → Horarios de atención                          │
│  media/        → Manejo de imágenes vía WhatsApp               │
└─────────────────────────────────────────────────────────────────┘
```

## Tecnología

- **Framework**: Wabot (@wabot-dev/framework v0.5.11)
- **Lenguaje**: TypeScript
- **Base de datos**: PostgreSQL
- **Canal**: WhatsApp Business API
- **Pagos**: Bold API
- **AI**: GPT-4o (via Wabot)

## Modelo de Negocio

Producto vendible B2C - cada negocio tiene su propia instancia del bot configurada con:
- Sus credenciales de Bold
- Su catálogo de productos
- Sus horarios de atención
- Su número de WhatsApp Business

## Métricas de Éxito

- Tiempo promedio para completar pedido: < 3 minutos
- Tasa de conversión de pedidos iniciados a pagados: > 70%
- Satisfacción del dueño: Capacidad de gestionar productos sin soporte técnico

## Riesgos y Mitigaciones

| Riesgo | Mitigación |
|--------|-----------|
| Bold no disponible en Colombia | Tener alternativa (MercadoPago) |
| WhatsApp Business no verificado | Usar imágenes enviadas por bot, no catálogo nativo |
| AI no entiende pedidos complejos | Flujo de confirmación paso a paso |

## Timeline Estimado

- Fase 1 (Core): 3-4 semanas
- Fase 2 (Testing): 1 semana
- Fase 3 (Deploy): 1 semana

Total: 5-6 semanas para MVP funcional

## Próximos Pasos

1. Crear cuenta de desarrollo en Bold para pruebas
2. Definir catálogo inicial del primer cliente (panadería)
3. Implementar módulos en orden: catalog → orders → payments → admin
4. Testing end-to-end con pedido real
5. Deploy y onboarding del primer cliente
