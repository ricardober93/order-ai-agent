# Diseno Tecnico: Entrega real de notificaciones por WhatsApp

## Context

El dominio del MVP ya produce eventos utiles: pedido creado, link de pago enviado, pago aprobado, pago expirado y actualizaciones de estado. El problema actual no es de negocio sino de frontera de salida: el sender de WhatsApp no hace entrega real y la validacion del canal depende de wiring implicito.

## Goals / Non-Goals

**Goals:**
- Entregar notificaciones reales al cliente y al admin a traves de un adapter reemplazable.
- Mantener el servicio de notificaciones testeable y desacoplado del transporte.
- Validar de forma temprana la configuracion requerida para `BOT_CHANNEL=whatsapp`.

**Non-Goals:**
- Cambiar el formato funcional de los mensajes mas alla de lo necesario para la entrega.
- Introducir un proveedor externo nuevo si el transporte actual puede abstraerse primero.
- Reescribir la logica de pedidos o pagos.

## Decisions

- El envio de mensajes debe pasar por una interfaz/adapter inyectable en lugar de un `console.log`.
  - Alternativa considerada: dejar el sender concreto y mockearlo en tests.
  - Razon: la frontera debe ser real en produccion y facil de sustituir en pruebas.
- El bootstrap de `whatsapp` debe validar su configuracion antes de registrar el controlador.
  - Alternativa considerada: fallar mas tarde cuando llegue el primer mensaje.
  - Razon: el error de configuracion debe aparecer al arrancar, no durante una venta.
- Las notificaciones criticas se mantendran en el servicio de notificaciones, no en los controladores.
  - Alternativa considerada: emitir mensajes directamente desde el flujo conversacional.
  - Razon: mantiene una sola fuente de verdad para el mensajero operativo.

## Risks / Trade-offs

- [Risk] Introducir un transporte real puede requerir credenciales o un proveedor adicional. -> Mitigation: encapsular la frontera y dejar tests desacoplados del proveedor.
- [Risk] Un mal bootstrap de WhatsApp puede bloquear arranques en entornos no configurados. -> Mitigation: validar solo lo requerido para el canal activo y documentarlo.
- [Risk] Los mensajes operativos pueden duplicarse si se mezclan rutas de notificacion. -> Mitigation: centralizar el envio en `NotificationService` y cubrirlo con tests.

## Migration Plan

1. Sustituir el sender stub por un adapter real o por una interfaz implementable.
2. Inyectar el transporte en `NotificationService`.
3. Ajustar `ProdWhatsAppController` y `run.ts` para validar el canal y su configuracion.
4. Verificar pedidos, pagos y expiraciones con pruebas unitarias e integracion.

## Open Questions

- Si el canal productivo debe usar un proveedor distinto a WhatsApp directo, eso se puede formalizar como un adapter posterior sin cambiar el contrato de la capability.
