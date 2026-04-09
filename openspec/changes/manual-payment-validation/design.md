## Context

**Estado actual**: El sistema actual soporta pagos únicamente mediante enlaces de pago Bold. Cuando un cliente confirma un pedido, el sistema genera un enlace de pago y lo envía al cliente. El pago se valida automáticamente vía webhook de Bold.

**Problema a resolver**: No todos los clientes usan enlaces de pago. Algunos clientes envían screenshot del comprobante de transferencia y necesitan que un administrador valide manualmente el pago. Actualmente no existe esta funcionalidad.

**Restricciones técnicas**:
- Mutuamente excluyentes: `PAYMENT_PROVIDER=bold` o `PAYMENT_PROVIDER=manual`
- Almacenamiento de imágenes: usar infraestructura existente (`MEDIA_STORAGE_PROVIDER=local|cloud`)
- Compatible con el flujo actual de pedidos y notificaciones

**Stakeholders**: Administradores del negocio (validadores), Clientes (envían screenshot)

## Goals / Non-Goals

**Goals:**
- Sistema de validación manual de pagos mediante screenshot
- Comandos admin para aprobar/rechazar/ver screenshots de pago
- Recordatorios automáticos al admin cada 30 minutos si el pago no se valida
- Notificaciones al cliente según resultado de validación
- Historial de validaciones por pago (auditoría)
- Datos de seguimiento para el admin (monto, fecha, referencia según cliente)

**Non-Goals:**
- Integración con otros proveedores de pago (solo Bold o Manual)
- Panel admin web (solo comandos via WhatsApp)
- Análisis automático de screenshots (OCR, etc.)
- Notificaciones push adicionales (solo WhatsApp)

## Decisions

### 1. Modelo de datos: Payment Entity

**Decisión**: Extender `Payment` entity con campos para validación manual.

**Alternativas evaluadas**:
- Nueva entidad `ManualPayment`: Agrega complejidad innecesaria ya que ambos métodos comparten lógica (monto, orden, estado)
- Extender Payment existente: Más simple, comparten repo y service

**Campos agregados**:
```typescript
interface IPaymentData {
  provider: 'bold' | 'manual'          // Proveedor de pago
  validationMethod?: 'manual' | 'bold' | 'screenshot'
  screenshotUrl?: string               // URL del screenshot
  validatedBy?: string                 // Admin que validó
  validatedAt?: string                 // Fecha de validación
  rejectionReason?: string            // Si fue rechazado
  validationHistory?: ValidationRecord[]
}
```

### 2. Configuración de proveedor

**Decisión**: Variable de entorno `PAYMENT_PROVIDER` que controla mutuamente el comportamiento.

**Alternativas evaluadas**:
- Flag booleano `ENABLE_MANUAL_PAYMENT`: Limitado, no permite extensión futura
- Variable string con valores definidos: Más flexible, explícito

```typescript
// En PaymentService
if (process.env.PAYMENT_PROVIDER === 'manual') {
  // Usar flujo de validación manual
} else {
  // Usar flujo Bold (default existing)
}
```

### 3. Almacenamiento de screenshots

**Decisión**: Usar infraestructura existente de `MEDIA_STORAGE_PROVIDER` (local/cloud).

**Alternativas evaluadas**:
- Nueva configuración específica para payments: Duplicación de configuración
- Reutilizar `MEDIA_STORAGE_PROVIDER`: aproveche infraestructura existente

**Proveedores soportados**:
- `local`: Sistema de archivos local (`uploads/media/`)
- `cloud`: Supabase Storage (ya configurado)

### 4. Flujo de recordatorios

**Decisión**: Cron job que verifica pagos pendientes cada 30 minutos, envía reminder al admin. Máximo 3 recordatorios antes de considerar el pago abandonado.

**Alternativas evaluadas**:
- setTimeout en memoria: No persiste si el bot se reinicia
- Cron job dedicado: Persistente, configurable, simple de implementar

```typescript
// Interval configurable via ADMIN_PAYMENT_REMINDER_MINUTES
const REMINDER_INTERVAL_MS = 30 * 60 * 1000 // default 30 min

// Máximo de recordatorios antes de cancelar
const MAX_REMINDERS = 3

// Tiempo máximo de espera configurable
const PAYMENT_EXPIRATION_HOURS = 24 // default 1 día, configurable via ADMIN_PAYMENT_EXPIRATION_HOURS
```

### 5. Comandos admin

**Decisión**: Extender `AdminCommandService` con nuevos comandos específicos para pagos.

**Comandos nuevos**:
```
@admin order <id> view-screenshot    - Ver imagen del screenshot
@admin order <id> validate-payment    - Aprobar pago manual
@admin order <id> reject-payment <razón> - Rechazar pago
@admin pending-payments               - Listar pagos pendientes
@admin payment <id> details           - Ver detalles completos
```

### 6. Historial de validaciones

**Decisión**: Nueva tabla `payment_validations` para auditoría.

**Alternativas evaluadas**:
- JSON en columna de payments: Limitado para queries
- Tabla separada: Mejor para queries, reporting, auditoría

```sql
CREATE TABLE payment_validations (
  id UUID PRIMARY KEY,
  payment_id UUID REFERENCES payments(id),
  action VARCHAR(30) NOT NULL,
  screenshot_url TEXT,
  performed_by VARCHAR(50),
  performed_at TIMESTAMP NOT NULL,
  reason TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);
```

## Risks / Trade-offs

### Risk: Admin no recibe la imagen si storage es local

**Riesgo**: Si `MEDIA_STORAGE_PROVIDER=local`, el admin en otro dispositivo no puede ver la imagen.

**Mitigación**: 
- Documentar que para uso multi-dispositivo usar `MEDIA_STORAGE_PROVIDER=cloud`
- O configurar un servidor web que sirvan los archivos locales (existente: `MEDIA_PUBLIC_BASE_URL`)

### Risk: Screenshot perdido si se reinicia el servidor antes de validar

**Riesgo**: La imagen se guarda pero si el servidor se reinicia antes de la validación, los archivos locales persisten.

**Mitigación**: El almacenamiento local persiste en disco, no hay pérdida de datos.

### Risk: Admin recibe muchos recordatorios

**Riesgo**: Si hay muchos pagos pendientes, el admin recibe spam de recordatorios.

**Mitigación**: 
- Solo envía reminder si hay cambios (pago sigue pendiente)
- Configurable `ADMIN_PAYMENT_REMINDER_MINUTES`

### Risk: Cliente puede reenviar screenshot de otro pago

**Riesgo**: Un cliente podría enviar screenshot de otra transacción.

**Mitigación**: 
- El admin ve los datos que el cliente reporta (monto, fecha, referencia)
- El admin decide si validar o no
- Historial queda registrado

## Migration Plan

1. **Pre-requisitos**:
   - Actualizar schema DB: nuevas columnas en `payments`, crear `payment_validations`
   - Agregar variables de entorno al `.env.example`

2. **Implementación por fases**:
   - Fase 1: Payment entity + PaymentService (flujo manual)
   - Fase 2: Media handling para screenshots
   - Fase 3: NotificationService (nuevas notificaciones)
   - Fase 4: Admin commands (validación)
   - Fase 5: Cron job para recordatorios
   - Fase 6: SalesAssistantModule (detectar imagen)

3. **Rollback**:
   - Si `PAYMENT_PROVIDER=bold` (default), el comportamiento actual no cambia
   - Para rollback de código: git revert
   - Para rollback de schema: regenerar con herramientas de migración

## Open Questions

### 1. ¿Cuántos recordatorios máximos?
**Respuesta**: Máximo 3 recordatorios. Después del tercer intento, se considera abandonado y se puede cancelar el pedido.

### 2. ¿Tiempo máximo de espera?
**Respuesta**: 1 día (24 horas) por defecto, configurable via `ADMIN_PAYMENT_EXPIRATION_HOURS`.

### 3. ¿Validación puede validar sin screenshot?
**Respuesta**: No. El admin siempre debe tener un screenshot para validar el pago. Si no hay screenshot, el comando `validate-payment` devolverá error.