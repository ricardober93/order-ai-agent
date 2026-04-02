# ADR 0001: Generar links de pago Bold desde WhatsApp y validar pago por webhook

## Status

Accepted

## Context

El producto funciona como bot de WhatsApp para tomar pedidos y guiar al cliente durante toda la compra. El equipo quiere evitar una interfaz web visible para el flujo de pago, pero sí necesita una forma confiable de generar links de pago en Bold y confirmar automáticamente cuando el pago se complete.

Bold permite crear links de pago y notificar cambios de estado por webhook. Eso implica que la experiencia del cliente puede vivir completamente en WhatsApp, mientras el backend procesa la creación del link y la validación del pago.

## Decision

Usaremos WhatsApp como interfaz principal del flujo de pago y un backend mínimo para:

1. Crear el link de pago en Bold desde el flujo conversacional.
2. Enviar ese link al cliente por WhatsApp.
3. Recibir el webhook de Bold en un endpoint HTTP interno.
4. Verificar la firma del webhook antes de aceptar el evento.
5. Marcar el pago y la orden como completados solo cuando Bold confirme el estado.
6. Notificar por WhatsApp el resultado del pago y el siguiente paso del pedido.

No construiremos una web pública de checkout propia para este flujo.

## Consequences

### Positive

- La experiencia del cliente queda centrada en WhatsApp.
- No se requiere panel web para vender el MVP.
- La validación del pago es automática y trazable.
- La arquitectura se mantiene simple: bot + backend + Bold.

### Tradeoffs

- Aun sin web pública, seguimos necesitando un backend HTTP expuesto para webhooks.
- El pago no puede depender de la confirmación manual del usuario.
- La disponibilidad del webhook es crítica para cerrar el ciclo del pedido.

### Implementation Notes

- `CreatePaymentLink` vive en la capa de aplicación.
- `ProcessPaymentWebhook` vive como handler HTTP del backend.
- `PaymentRepository` persiste el estado del pago.
- `OrderService` o su equivalente actualiza la orden cuando el pago queda aprobado.
- `NotificationService` informa el cambio al cliente por WhatsApp.

## Related

- `src/modules/payments/domain/Payment.ts`
- `src/modules/payments/infrastructure/BoldClient.ts`
- `src/modules/payments/infrastructure/PaymentRepository.ts`
- `src/modules/orders/application/OrderService.ts`
