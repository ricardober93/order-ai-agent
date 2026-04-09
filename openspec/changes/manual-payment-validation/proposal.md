## Why

Actualmente el sistema solo soporta pagos mediante enlaces de Bold (pago automático). Sin embargo, algunos clientes requieren validar pagos mediante screenshot/envio de imagen, donde un administrador debe aprobar manualmente la transacción. Esta funcionalidad es necesaria para clientes que no utilizan enlaces de pago directos y para auditoría de transacciones.

## What Changes

- **Nuevo**: Sistema de validación manual de pagos mediante screenshot
- **Nuevo**: Configuración de proveedor de pagos (`PAYMENT_PROVIDER=manual|bold`)
- **Nuevo**: Almacenamiento de imágenes de comprobante de pago (local/cloud)
- **Nuevo**: Comandos admin para validar/rechazar/ver screenshots de pago
- **Nuevo**: Sistema de recordatorios al admin para pagos pendientes de validación
- **Nuevo**: Historial de validaciones por pago para auditoría
- **Modificación**: Payment entity y PaymentService para soportar ambos proveedores
- **Modificación**: NotificationService para nuevas notificaciones (screenshot recibido, recordatorio, validación completada)

## Capabilities

### New Capabilities

- **manual-payment-validation**: Validación manual de pagos mediante screenshot enviado por cliente y aprobado por administrador. Incluye:
  - Recepción de imagen de comprobante de pago
  - Almacenamiento de screenshot (local/cloud configurable)
  - Notificación al admin con datos de seguimiento
  - Comandos de validación (approve/reject/view)
  - Recordatorios automáticos cada 30 minutos
  - Historial de validaciones para auditoría

### Modified Capabilities

- **payment-processing**: El procesamiento de pagos现有 spec needs modification to support manual validation method in addition to Bold automatic processing

## Impact

- Módulos afectados: `payments`, `orders`, `notifications`, `admin`, `sales-assistant`
- Nuevas variables de entorno: `PAYMENT_PROVIDER`, `ADMIN_PAYMENT_REMINDER_MINUTES`, `ADMIN_PAYMENT_EXPIRATION_HOURS`
- Schema DB: nuevas columnas en tabla `payments`, nueva tabla `payment_validations`
- Dependencias existentes: `MEDIA_STORAGE_PROVIDER`, Supabase (si cloud)