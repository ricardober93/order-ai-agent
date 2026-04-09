## ADDED Requirements

### Requirement: Sistema soporta validación manual de pagos
El sistema SHALL permitir la validación manual de pagos mediante screenshot enviado por el cliente cuando el proveedor de pago está configurado como `manual`.

#### Scenario: Cliente confirma pedido con pago manual
- **WHEN** el cliente confirma un pedido Y `PAYMENT_PROVIDER=manual`
- **THEN** el sistema SHALL enviar un mensaje al cliente solicitando el screenshot del pago

#### Scenario: Cliente envía screenshot de pago
- **WHEN** el cliente envía una imagen Y existe un pedido en estado `pending_payment` o `awaiting_deposit` para ese cliente
- **THEN** el sistema SHALL guardar la imagen Y marcar el pago como `awaiting_validation` Y notificar al administrador

### Requirement: Screenshot se almacena correctamente
El sistema SHALL almacenar el screenshot del pago en el proveedor configurado (`local` o `cloud`) y guardar la URL en el registro del pago.

#### Scenario: Storage configurado como local
- **WHEN** se guarda un screenshot Y `MEDIA_STORAGE_PROVIDER=local`
- **THEN** la imagen SHALL guardarse en el sistema de archivos local Y la URL del screenshot será `{MEDIA_PUBLIC_BASE_URL}/payments/{paymentId}.{ext}`

#### Scenario: Storage configurado como cloud
- **WHEN** se guarda un screenshot Y `MEDIA_STORAGE_PROVIDER=cloud`
- **THEN** la imagen SHALL guardarse en Supabase Storage Y la URL del screenshot será la URL pública del bucket

### Requirement: Admin recibe notificación de screenshot recibido
El sistema SHALL notificar al administrador cuando un cliente envíe un screenshot de pago, incluyendo datos de seguimiento.

#### Scenario: Admin recibe notificación de screenshot
- **WHEN** un cliente envía un screenshot de pago
- **THEN** el admin SHALL recibir un mensaje de WhatsApp con:
  - ID del pedido
  - Monto reportado por el cliente
  - Fecha/hora del pago reportado
  - Número de referencia reportado
  - Número del cliente
  - Link/acción para ver la imagen

### Requirement: Admin puede validar manualmente el pago
El sistema SHALL permitir al administrador aprobar un pago manual mediante comando de WhatsApp.

#### Scenario: Admin aprueba el pago
- **WHEN** el admin envía `@admin order {orderId} validate-payment` Y el pago está en estado `awaiting_validation`
- **THEN** el sistema SHALL:
  - Marcar el pago como `completed`
  - Registrar `validatedBy` con el número del admin
  - Registrar `validatedAt` con la fecha/hora actual
  - Crear registro en historial de validaciones
  - Notificar al cliente que el pago fue confirmado

#### Scenario: Admin rechaza el pago
- **WHEN** el admin envía `@admin order {orderId} reject-payment {razón}` Y el pago está en estado `awaiting_validation`
- **THEN** el sistema SHALL:
  - Marcar el pago como `failed`
  - Registrar `rejectionReason` con la razón proporcionada
  - Registrar `validatedBy` con el número del admin
  - Crear registro en historial de validaciones
  - Notificar al cliente que el pago no pudo ser validado Y solicitar un nuevo screenshot

### Requirement: Admin puede ver el screenshot del pago
El sistema SHALL permitir al administrador visualizar el screenshot del pago mediante comando.

#### Scenario: Admin solicita ver screenshot
- **WHEN** el admin envía `@admin order {orderId} view-screenshot`
- **THEN** el sistema SHALL:
  - Enviar la imagen del screenshot al admin
  - Si storage es local y admin está en otro dispositivo, incluir la URL pública

### Requirement: Recordatorios automáticos al admin
El sistema SHALL enviar recordatorios al administrador cada 30 minutos (configurable) si hay pagos pendientes de validación.

#### Scenario: Primer recordatorio después de 30 minutos
- **WHEN** existe un pago en estado `awaiting_validation` por más de 30 minutos Y `reminderCount < 3`
- **THEN** el sistema SHALL enviar un recordatorio al admin con:
  - Cantidad de pagos pendientes
  - IDs de los pedidos pendientes
  - Acción sugerida: `@admin pending-payments`
- **AND** incrementar `reminderCount` en 1

#### Scenario: Tercer recordatorio - máximo alcanzado
- **WHEN** existe un pago con `reminderCount >= 3` en estado `awaiting_validation`
- **THEN** el sistema SHALL NO enviar más recordatorios
- **AND** esperar hasta que el admin valide o expire el pago

### Requirement: Expiración automática de pagos no validados
El sistema SHALL cancelar automáticamente un pago que no ha sido validado después de 24 horas (configurable).

#### Scenario: Pago expira por tiempo
- **WHEN** existe un pago en estado `awaiting_validation` por más de 24 horas (configurable via `ADMIN_PAYMENT_EXPIRATION_HOURS`)
- **THEN** el sistema SHALL:
  - Marcar el pago como `expired`
  - Cancelar el pedido asociado
  - Notificar al cliente: "Tu pago no fue validado a tiempo. Por favor inicia un nuevo pedido."

#### Scenario: Pago rechazado por admin y cliente reintenta
- **WHEN** el cliente envía un nuevo screenshot después de que su pago fue rechazado
- **THEN** el sistema SHALL crear un nuevo registro en el historial
- **AND** el flujo de validación comienza de nuevo

### Requirement: Historial de validaciones para auditoría
El sistema SHALL mantener un registro completo de todas las acciones de validación por cada pago.

#### Scenario: Se guarda historial de validación
- **WHEN** se realiza una validación (approve/reject/screenshot received)
- **THEN** el sistema SHALL crear un registro en la tabla `payment_validations` con:
  - ID único
  - ID del pago
  - Acción realizada
  - URL del screenshot (si aplica)
  - Quién realizó la acción
  - Fecha/hora
  - Razón (si aplica)

#### Scenario: Admin consulta historial de un pago
- **WHEN** el admin envía `@admin payment {paymentId} details`
- **THEN** el sistema SHALL mostrar:
  - Datos actuales del pago
  - Historial completo de validaciones

### Requirement: Configuración de proveedor de pagos
El sistema SHALL respetar la variable de entorno `PAYMENT_PROVIDER` para determinar el flujo de pago.

#### Scenario: Proveedor es Bold
- **WHEN** `PAYMENT_PROVIDER=bold` o no está definido
- **THEN** el sistema SHALL usar el flujo actual de enlaces Bold Y NO permitirá validación manual de pagos

#### Scenario: Proveedor es Manual
- **WHEN** `PAYMENT_PROVIDER=manual`
- **THEN** el sistema SHALL usar el flujo de validación manual de pagos Y NO generará enlaces Bold

### Requirement: Admin puede listar pagos pendientes
El sistema SHALL permitir al administrador listar todos los pagos que están esperando validación.

#### Scenario: Admin lista pagos pendientes
- **WHEN** el admin envía `@admin pending-payments`
- **THEN** el sistema SHALL mostrar una lista de todos los pagos en estado `awaiting_validation` con:
  - ID del pedido
  - Monto
  - Cliente
  - Tiempo esperando validación