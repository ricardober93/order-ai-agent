## Why

El flujo actual de pedidos no soporta el modelo de negocio de la panadería donde se requiere un anticipo del 50% para confirmar el pedido. El chat con el cliente muestra que el pago del anticipo es un paso crítico que filtra clientes serios antes de invertir tiempo en detalles como sabores y fechas. Sin esta lógica, el sistema no puede reflejar el proceso real de venta.

## What Changes

- Añadir campo `depositAmount` y `depositPaid` a la entidad Order para rastrear el anticipo
- Crear estado intermedio `AWAITING_DEPOSIT` entre CART y PENDING_PAYMENT
- Añadir transición de `confirmOrder()` que establece el monto del anticipo (50% del total)
- Modificar `SalesAssistantModule` para gestionar el flujo de anticipo
- Validar que el monto pagado coincida con el anticipo esperado antes de proceder
- Registrar el 50% restante como monto pendiente para cobro final
- Añadir tests unitarios para el nuevo flujo de anticipo

## Capabilities

### New Capabilities
- **order-deposit**: Gestión del anticipo del 50% en pedidos - incluye estados de pago, validación de montos, y cobro del saldo restante al entregar

### Modified Capabilities
- `order-state-machine`: Necesita扩展 con el nuevo estado AWAITING_DEPOSIT y sus transiciones

## Impact

- Entidad Order en `src/modules/orders/domain/Order.ts`
- Tipos de Order en `src/modules/orders/domain/OrderTypes.ts`
- Módulo de ventas `src/modules/sales-assistant/SalesAssistantModule.ts`
- Tests en `src/modules/orders/domain/Order.unit.test.ts`
