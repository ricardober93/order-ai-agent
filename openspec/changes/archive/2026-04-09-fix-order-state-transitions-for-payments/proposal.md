## Why

Cuando una orden está en `awaiting_deposit` y se valida un pago (manual o vía webhook Bold), la orden no avanza de estado. `PaymentService.validateManualPayment()` y `PaymentService.processPaymentWebhook()` solo manejan el caso `order.status === PENDING_PAYMENT`, ignorando `AWAITING_DEPOSIT`. El resultado: pagos completados pero órdenes trabadas, sin notificación al cliente ni al admin.

## What Changes

- `PaymentService.validateManualPayment()`: manejar órdenes en `awaiting_deposit` — si es anticipo, avanza a `pending_payment`; si es pago completo, avanza a `pending_payment` y luego a `paid`.
- `PaymentService.processPaymentWebhook()`: manejar órdenes en `awaiting_deposit` cuando Bold confirma un pago completo, avanzando a `paid`.
- Notificaciones apropiadas para cada caso: anticipo validado vs pago completo.
- Tests unitarios para cubrir los nuevos caminos de transición.

## Capabilities

### New Capabilities

- `payment-state-transitions`: transiciones correctas de estado de orden cuando se recibe confirmación de pago (manual o Bold) desde cualquier estado válido (`awaiting_deposit` o `pending_payment`).

### Modified Capabilities

## Impact

- `src/modules/payments/application/PaymentService.ts` — lógica de `validateManualPayment()` y `processPaymentWebhook()`
- `src/modules/orders/domain/Order.ts` — sin cambios (la máquina de estados actual soporta las transiciones necesarias)
- Tests unitarios en `PaymentService.unit.test.ts` y `Order.unit.test.ts`