# Propuesta: Webhook de pagos Bold

## Why

Hoy el módulo de pagos puede crear links y validar firmas, pero no existe un webhook HTTP que reciba el evento de Bold y complete la orden cuando el pago se confirma. Eso deja un hueco funcional: el sistema no puede pasar de `pending_payment` a `paid` de forma automática.

## What Changes

- Agregar un endpoint HTTP para recibir webhooks de Bold.
- Validar la firma del webhook usando la lógica existente de `BoldClient`.
- Parsear el payload entrante y detectar pagos confirmados, fallidos o pendientes.
- Conectar el webhook con `OrderService.markOrderAsPaid(paymentId)`.
- Hacer el flujo idempotente para tolerar reintentos de Bold sin duplicar efectos.
- Persistir o reutilizar el `paymentId` para encontrar la orden correspondiente.
- **BREAKING**: se espera que el flujo de creación del link de pago incluya un `callback_url` apuntando al webhook nuevo.

## Capabilities

### New Capabilities
- `bold-payment-webhook`: recepción, validación y procesamiento del webhook de Bold para confirmar pagos y actualizar órdenes.

### Modified Capabilities
- `payments`: el comportamiento de creación de links de pago cambia para soportar el callback del webhook y enlazar la confirmación de pago con la orden.

## Impact

- `src/modules/payments/`: reutilizar `BoldClient` para validación de firma y sumar la capa de procesamiento del webhook.
- `src/modules/orders/`: confirmar órdenes pagadas, manejar idempotencia y notificaciones.
- `src/modules/orders/application/CartService.ts`: asegurar que el `paymentId` quede asociado a la orden o al flujo de pago.
- Runtime de la app: agregar una entrada HTTP para exponer el webhook.
- Tests: cubrir firma inválida, pago aprobado, pago pendiente/fallido e idempotencia.
