## Context

El flujo de pagos actual tiene una inconsistencia: cuando una orden está en estado `awaiting_deposit` (esperando el anticipo del 50%) y se confirma un pago, la orden no avanza de estado.

**Flujo actual roto:**
1. Cliente confirma orden → estado: `awaiting_deposit`
2. Cliente paga (manual o Bold) → payment se marca `completed`
3. PaymentService ignora la orden porque solo maneja `pending_payment`
4. Orden queda trabada en `awaiting_deposit`

**Archivos afectados:**
- `src/modules/payments/application/PaymentService.ts`
  - `validateManualPayment()` (línea 316-344)
  - `processPaymentWebhook()` (línea 200-209)

**Máquina de estados existente:** La entity `Order` ya tiene `markDepositAsPaid()` que permite `awaiting_deposit → pending_payment`. El problema es que nadie lo llama desde PaymentService.

## Goals / Non-Goals

**Goals:**
- Fix `validateManualPayment()` para manejar órdenes en `awaiting_deposit`
- Fix `processPaymentWebhook()` para manejar órdenes en `awaiting_deposit`  
- Notificaciones apropiadas: anticipo vs pago completo
- Cobertura de tests para los nuevos caminos

**Non-Goals:**
- No modificar la máquina de estados de `Order.ts`
- No agregar nuevas formas de pago
- No crear nueva UI o API REST

## Decisions

### D1: Usar dos transiciones secuenciales en lugar de salto directo

**Alternativa considerada:** Agregar transición directa `awaiting_deposit → paid` en la máquina de estados.

**Decision:** Usar `markDepositAsPaid()` + `markAsPaid()` secuenciales.

**Rationale:**
- Preserva la integridad de la máquina de estados existente
- Mantiene audit trail completo (pasa por `pending_payment` aunque sea instantáneo)
- Menos riesgo de romper otros flujos que dependan de `pending_payment` como estado intermedio
- Si algo falla entre las dos transiciones, la orden queda en `pending_payment` (recuperable) en lugar de estado inconsistente

### D2: Distinguir anticipo vs pago completo por monto

**Alternativa considerada:** Agregar campo `isFullPayment` al payment.

**Decision:** Comparar `payment.amount` vs `order.total`.

**Rationale:**
- El monto ya está disponible en el payment validado
- Para anticipo: `amount < total` (asumimos 50%)
- Para pago completo: `amount >= total`
- No requiere cambios en el schema de la base de datos

### D3: Notificaciones según tipo de pago

| Caso | Cliente | Admin |
|------|---------|-------|
| Anticipo validado | "Tu anticipo fue validado ✓ Queda pendiente el restante" | - |
| Pago completo validado | "Tu pago fue validado ✓ Tu pedido avanza" | `notifyNewPaidOrder` |

## Risks / Trade-offs

- **[Risk]** Si el cliente paga más del total (sobrepago), se treata como pago completo → Mitigation: En `Order.applyOverpayment()` ya maneja sobrepagos, no hay acción adicional necesaria.

- **[Risk]** Si el monto del pago es exactamente igual al anticipo pero el cliente pagó el total → Mitigation: Asumimos que siempre que `amount < total` es anticipo. Si el cliente pagó el total pero el monto coincide con el anticipo, queda como anticipo. Para resolver esto requeriría un campo explícito, pero es un caso extremo.

- **[Risk]** Double notification si Bold webhook llega después de validación manual → Mitigation: El payment ya estaría en `COMPLETED`, la segunda validación no ejecutaría la transición porque `order.status !== PENDING_PAYMENT`.

## Migration Plan

1. Modificar `PaymentService.validateManualPayment()` — agregar handling de `awaiting_deposit`
2. Modificar `PaymentService.processPaymentWebhook()` — agregar handling de `awaiting_deposit`
3. Agregar tests unitarios para los nuevos caminos
4. Run `npm run test:unit` para verificar

No hay migración de datos ni rollback necesario — el fix es puramente lógica en memoria.

## Open Questions

- ¿Hay algún caso donde el monto del anticipo no sea exactamente 50%? Por ahora asumimos 50% fijo.