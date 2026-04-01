# WhatsApp Order Bot

## Why

El MVP ya tiene buena parte de los módulos de negocio, pero el controlador todavía no cuenta con una capa de orquestación conversacional que pueda invocar acciones reales de catálogo, carrito, pedido y pago de forma estructurada. La guía de Wabot para `@mindsetModule` indica que la funcionalidad conversacional debe vivir en módulos invocables, no solo en un `workflow()` descriptivo.

## What Changes

- Se agrega una capa de orquestación para el bot de ventas que expone acciones como módulos invocables desde la mentalidad.
- Se mantiene `MyChatController` y `ProdWhatsAppController` como adaptadores del canal, con la misma lógica de ventas compartida.
- Se conecta la conversación con servicios existentes de catálogo, clientes, pedidos, pagos, notificaciones y horarios.
- Se preserva el bypass de comandos `@admin` y la validación de horarios antes de iniciar el flujo de venta.
- Se prepara el bot para pasar de un prompt narrativo a una conversación que pueda ejecutar acciones concretas.

## Capabilities

### New Capabilities

- `sales-assistant-orchestration`: Orquestación conversacional del bot de ventas con módulos invocables para catálogo, carrito, pedido, pago y contexto del cliente.

### Modified Capabilities

- None.

## Impact

- `src/mindsets/MyMindset.ts`
- `src/controllers/MyChatController.ts`
- `src/controllers/ProdWhatsAppController.ts`
- `src/run.ts`
- nuevos módulos de conversación y requests para el mindset
- reutilización de `catalog`, `orders`, `payments`, `customers`, `notifications` y `scheduling`
- dependencias del framework Wabot para `@mindsetModule`, `@description` y validación de parámetros
