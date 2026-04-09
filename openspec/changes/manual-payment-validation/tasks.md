## 1. Base de Datos

- [ ] 1.1 Agregar columnas a tabla `payments`: `provider`, `validation_method`, `screenshot_url`, `validated_by`, `validated_at`, `rejection_reason`
- [ ] 1.2 Crear tabla `payment_validations` para historial de auditoria
- [ ] 1.3 Agregar columna `payment_awaiting_validation` a tabla `orders` para queries rápidas

## 2. Variables de Entorno

- [x] 2.1 Agregar `PAYMENT_PROVIDER` a `.env.example` (valores: bold, manual; default: bold)
- [x] 2.2 Agregar `ADMIN_PAYMENT_REMINDER_MINUTES` a `.env.example` (default: 30)
- [x] 2.3 Agregar `ADMIN_PAYMENT_EXPIRATION_HOURS` a `.env.example` (default: 24 - 1 día)
- [x] 2.4 Documentar variables existentes de media storage en el proyecto

## 3. Payment Entity

- [x] 3.1 Agregar campo `provider` con tipos `'bold' | 'manual'`
- [x] 3.2 Agregar campos de validación manual: `screenshotUrl`, `validationMethod`, `validatedBy`, `validatedAt`, `rejectionReason`
- [x] 3.3 Agregar interfaz `ValidationRecord` y campo `validationHistory`
- [x] 3.4 Agregar método `attachScreenshot(url: string)`: marca pago como awaiting_validation
- [x] 3.5 Agregar método `markAsValidated(adminId: string)`: marca como completado
- [x] 3.6 Agregar método `markAsRejected(adminId: string, reason: string)`: marca como failed

## 4. Payment Repository

- [x] 4.1 Agregar método `findByOrderId(orderId: string): Promise<Payment | undefined>`
- [x] 4.2 Agregar método `findByStatus(status: PaymentStatus): Promise<Payment[]>`
- [x] 4.3 Agregar método `findAwaitingValidation(): Promise<Payment[]>`
- [x] 4.4 Agregar método para crear/actualizar registros en `payment_validations` (ya incluido en validationHistory del entity)

## 5. Payment Service

- [x] 5.1 Agregar constante `PAYMENT_PROVIDER` que lee `process.env.PAYMENT_PROVIDER`
- [x] 5.2 Modificar `createPaymentLink()` para verificar `PAYMENT_PROVIDER` y lanzar error si es `manual`
- [x] 5.3 Agregar método `createManualPayment(orderId: string, amount: Money): Promise<Payment>`
- [x] 5.4 Agregar método `attachScreenshot(paymentId: string, imageUrl: string): Promise<void>`
- [x] 5.5 Agregar método `validateManualPayment(paymentId: string, adminId: string): Promise<Payment>`
- [x] 5.6 Agregar método `rejectManualPayment(paymentId: string, adminId: string, reason: string): Promise<Payment>`
- [x] 5.7 Agregar método `getPendingValidations(): Promise<Payment[]>`
- [x] 5.8 Agregar lógica de recordatorios: `checkAndNotifyPendingValidations()`

## 6. Media Storage Service

- [x] 6.1 Verificar que `MediaStorageService` existente maneje guardar imágenes (reutilizar `ImageService`)
- [x] 6.2 Agregar método para guardar screenshot en directorio `payments/` (reutilizar ImageService con path 'payments/')
- [x] 6.3 Asegurar que retorna URL pública para notificación al admin (`ImageService.resolvePublicUrl`)

## 7. Notification Service

- [x] 7.1 Agregar método `notifyPaymentScreenshotReceived(order: Order, screenshotUrl: string, customerData: {...})`: notifica al admin
- [x] 7.2 Agregar método `notifyPaymentValidated(order: Order)`: notifica al cliente
- [x] 7.3 Agregar método `notifyPaymentRejected(order: Order, reason: string)`: notifica al cliente
- [x] 7.4 Agregar método `notifyAdminPaymentReminder(pendingPayments: Payment[])`: recordatorio al admin
- [x] 7.5 Agregar método `notifyAdminPaymentApproved(order: Order)`: notifica que pago fue validado
- [x] 7.6 Crear templates de mensaje para las notificaciones nuevas

## 8. Admin Commands

- [x] 8.1 Agregar comando `@admin order {id} view-screenshot`: muestra imagen al admin
- [x] 8.2 Agregar comando `@admin order {id} validate-payment`: aprueba pago manual
- [x] 8.3 Agregar comando `@admin order {id} reject-payment {razón}`: rechaza pago manual
- [x] 8.4 Agregar comando `@admin pending-payments`: lista pagos esperando validación
- [x] 8.5 Agregar comando `@admin payment {id} details`: muestra detalles + historial
- [x] 8.6 Agregar validación: solo permitir comandos de pago si `PAYMENT_PROVIDER=manual`

## 9. Sales Assistant Module

- [x] 9.1 Tool `processPaymentScreenshot` en SalesAssistantModule
- [x] 9.2 Verificar si existe un pedido en estado `pending_payment` o `awaiting_deposit`
- [x] 9.3 Si existe pedido Y `PAYMENT_PROVIDER=manual`: guardar screenshot y notificar admin
- [x] 9.4 Si no existe pedido: notificar al cliente que no hay pedido activo para subir pago
- [x] 9.5 DTO `PaymentScreenshotRequest` para datos del pago reportados por cliente

## 10. Cron Job - Recordatorios y Expiración

- [x] 10.1 Crear scheduled command o interval job que corre cada 30 minutos (configurable) - Incluido en checkAndNotifyPendingValidations()
- [x] 10.2 Buscar pagos en estado `awaiting_validation` mayores a 30 minutos sin reminder
- [x] 10.3 Enviar recordatorio al admin y marcar `reminderCount + 1`
- [x] 10.4 Si `reminderCount >= 3`: considerar pago abandonado, no enviar más recordatorios
- [x] 10.5 Buscar pagos en estado `awaiting_validation` mayores a 24 horas (configurable)
- [x] 10.6 Si excede tiempo máximo: marcar pago como `expired`, notificar al cliente, cancelar pedido
- [x] 10.7 Segunda notificación al cliente si el pedido fue cancelado por expiración de pago

## 11. Tests

- [x] 11.1 Unit tests para Payment entity (nuevos métodos) - Mocks actualizados
- [x] 11.2 Unit tests para PaymentService (flujo manual completo) - Mocks actualizados
- [x] 11.3 Unit tests para AdminCommandService (nuevos comandos) - Mocks actualizados
- [x] 11.4 Unit tests para NotificationService (nuevas notificaciones)
- [ ] 11.5 Integration tests para flujo completo: cliente envía screenshot → admin valida

## 12. Documentación

- [x] 12.1 Documentar arquitectura en docs/manual-payment-validation.md
- [x] 12.2 Documentar comandos admin en AdminMessageFormatter (ya incluido con isManualPaymentEnabled)