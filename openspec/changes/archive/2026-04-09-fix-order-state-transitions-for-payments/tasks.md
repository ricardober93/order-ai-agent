## 1. Fix validateManualPayment() en PaymentService

- [x] 1.1 Agregar handling para `order.status === ORDER_STATUS.AWAITING_DEPOSIT` en `validateManualPayment()`
- [x] 1.2 Si `payment.amount < order.total`: solo llamar `markDepositAsPaid()` (anticipo)
- [x] 1.3 Si `payment.amount >= order.total`: llamar `markDepositAsPaid()` + `markAsPaid()` (pago completo)
- [x] 1.4 Enviar `notifyPaymentValidated` al cliente en ambos casos
- [x] 1.5 Enviar `notifyNewPaidOrder` al admin solo si es pago completo

## 2. Fix processPaymentWebhook() en PaymentService

- [x] 2.1 Agregar handling para `order.status === ORDER_STATUS.AWAITING_DEPOSIT` cuando `payment.status === PAYMENT_STATUS.COMPLETED`
- [x] 2.2 Llamar `markDepositAsPaid()` + `markAsPaid()` para avanzar a `paid`
- [x] 2.3 Enviar `notifyNewPaidOrder` al admin (comportamiento existente para Bold)

## 3. Agregar tests unitarios

- [x] 3.1 Test: validar anticipo manual cuando orden está en `awaiting_deposit` → avanza a `pending_payment`
- [x] 3.2 Test: validar pago completo manual cuando orden está en `awaiting_deposit` → avanza a `paid`
- [x] 3.3 Test: Bold webhook cuando orden está en `awaiting_deposit` → avanza a `paid`
- [x] 3.4 Test: verificar notificaciones enviadas según tipo de pago

## 4. Verificar implementación

- [x] 4.1 Ejecutar `npm run test:unit` para verificar todos los tests pasan
- [x] 4.2 Ejecutar `npm run tsc` para verificar typecheck