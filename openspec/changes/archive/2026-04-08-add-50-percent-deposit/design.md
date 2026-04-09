## Context

El sistema actual de pedidos tiene un flujo lineal: cart → pending_payment → paid → preparing → ready → delivered. Sin embargo, el modelo de negocio de la panadería requiere un paso intermedio de anticipo del 50% que ocurre ANTES de definir detalles como sabores y fecha de entrega. El chat muestra:

1. Cliente envía foto de referencia → Vendedor cotiza (precio, porciones)
2. Cliente acepta → Vendedor genera QR/link para pago del 50%
3. Cliente paga → AHORA el vendedor pregunta sabores y define fecha
4. Entrega → Cliente paga el 50% restante

Este flujo requiere modificar la máquina de estados y añadir lógica de depósito.

## Goals / Non-Goals

**Goals:**
- Añadir estado `AWAITING_DEPOSIT` en la máquina de estados del pedido
- Permitir que el cliente pague el anticipo (50%) mediante link Bold
- Registrar el monto del anticipo y el monto restante (50% restante)
- Validar que el cliente pagó el monto correcto antes de avanzar al estado `PENDING_PAYMENT`
- Guardar registro de que el anticipo fue recibido para auditoría
- Generar cobro del 50% restante al marcar el pedido como `DELIVERED`

**Non-Goals:**
- No modificar el proceso de pago existente de Bold (solo añadir lógica de montos)
- No implementar selección de sabores (es otro cambio)
- No manejardevoluciones de anticipo (futuro)
- No modificar la lógica de horarios de negocio

## Decisions

### D1: Nuevo estado AWAITING_DEPOSIT

**Decisión:** Insertar `AWAITING_DEPOSIT` entre `CART` y `PENDING_PAYMENT`

```
CART → AWAITING_DEPOSIT → PENDING_PAYMENT → PAID → ...
```

**Alternativas consideradas:**
- Usar `PENDING_PAYMENT` actual con monto del 50% → Requiere modificar la semántica del estado
- Crear sub-estado dentro de `PENDING_PAYMENT` → Añade complejidad sin beneficios

**Rationale:** El estado `AWAITING_DEPOSIT` es semánticamente claro y permite separar la lógica del anticipo del pago completo.

### D2: Campos de depósito en Order

**Decisión:** Añadir tres campos a `IOrderData`:
- `depositAmount`: Money - monto del anticipo (50% del total)
- `depositPaid`: boolean - si el anticipo fue recibido
- `remainingAmount`: Money - saldo pendiente (50% restante)

**Alternativas consideradas:**
- Calcular el anticipo dinámicamente en tiempo de ejecución → Más complejo de auditar
- Usar Payment existente con monto del 50% → El Payment representa el link de pago, no el estado del depósito

**Rationale:** Tener los montos explícitos en el Order facilita la auditoría y el cobro del saldo.

### D3: Transición desde confirmOrder()

**Decisión:** `confirmOrder()` ahora crea el pedido en estado `AWAITING_DEPOSIT` (no `PENDING_PAYMENT`), y establece los montos de anticipo y saldo.

**Rationale:** El flujo real muestra que primero se cotiza, el cliente acepta, y luego se genera el link para el anticipo.

### D4: Validación de anticipo recibido

**Decisión:** El webhook de Bold al recibir `SALE_APPROVED` verifica si el monto corresponde al anticipo esperado. Si es así, marca `depositPaid = true` y transicióna a `PENDING_PAYMENT`.

**Rationale:** El sistema debe confirmar que el cliente pagó el monto correcto (50%), no cualquier monto.

## Risks / Trade-offs

- **[Risk]** Cliente paga menos del anticipo esperado → [Mitigation] Validar monto en webhook antes de confirmar
- **[Risk]** Cliente paga el 100% en lugar del 50% → [Mitigation] Aceptar como anticipo y recalcular remainingAmount
- **[Risk]** Link de pago expira antes de que el cliente pague → [Mitigation] Mantener el mismo flujo de expiración existente
- **[Trade-off]** Complejidad adicional en la máquina de estados → [Mitigation] Beneficio de claridad en el flujo de negocio justifica el cambio
