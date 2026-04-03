# Propuesta: Entrega real de notificaciones por WhatsApp

## Why

El MVP ya puede armar pedidos, cobrar y cambiar estados, pero la capa de notificaciones sigue sin entregar mensajes reales: hoy solo imprime en consola. Eso deja al cliente y al admin sin avisos críticos de pedido, pago y expiracion, por lo que el flujo comercial no termina de forma operable.

## What Changes

- Reemplazar el sender de notificaciones por una implementacion real de transporte de WhatsApp.
- Hacer inyectable la frontera de envio para que el servicio de notificaciones no dependa de un stub hardcodeado.
- Asegurar que los mensajes de pedido, link de pago, confirmacion de pago y expiracion se entreguen por un canal real.
- Endurecer el bootstrap del canal de WhatsApp para que la app falle pronto si faltan las variables necesarias para operar.

## Capabilities

### New Capabilities
- `whatsapp-notification-delivery`: Entrega de notificaciones de cliente y admin por un transporte de WhatsApp real, con bootstrap y validacion del canal.

### Modified Capabilities
- None

## Impact

- `src/modules/notifications/*`
- `src/controllers/ProdWhatsAppController.ts`
- `src/run.ts`
- pruebas unitarias e integracion que validan entrega y bootstrap
