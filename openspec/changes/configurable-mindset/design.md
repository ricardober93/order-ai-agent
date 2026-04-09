## Context

El mindset actual (`MyMindset`) retorna strings hardcodeados en cada método. Esto funciona para un solo negocio pero no permite reutilizar la estructura para otros. El framework ya soporta `personality` y `emotions` en `IMindsetIdentity`, pero no los usamos. El workflow actual tiene 15 pasos secuenciales tipo e-commerce que no reflejan el flujo real de un encargue (cotización → anticipo → personalización post-pago).

El sistema de DI del framework (`@wabot-dev/framework`) permite inyectar dependencias en el mindset a través del constructor.

## Goals / Non-Goals

**Goals:**
- Hacer el mindset configurable por negocio sin cambiar código, solo configuración
- Reescribir el workflow como fases flexibles (descubrir, cotizar, cerrar, personalizar, seguir)
- Agregar `personality` y `emotions` a la identidad del bot
- Mantener `SalesAssistantModule` sin cambios (sus herramientas son genéricas)
- Proporcionar una implementación por defecto que reproduzca el comportamiento actual y una implementación "tortas" como ejemplo

**Non-Goals:**
- No modificar `SalesAssistantModule` ni los módulos de dominio
- No crear una UI de administración para configurar el mindset
- No persistir `BusinessConfig` en base de datos (se configura en código)
- No cambiar el sistema de DI del framework

## Decisions

### 1. BusinessConfig como interfaz inyectable, no archivo de configuración

**Decisión**: `BusinessConfig` será una interfaz TypeScript con una implementación concreta registrada en el contenedor DI del framework.

**Alternativas considered**:
- Archivo JSON/YAML de configuración: más flexible pero pierde tipado y validación compile-time
- Variables de entorno: demasiado plano para personalidad, emociones y fases
- Tabla en base de datos: over-engineering para MVP

**Rationale**: La interfaz con DI da tipado, validación en compile-time y facilidad de testing. Un archivo JSON sería más dinámico pero el mindset se construye una vez al inicio de la app, no cambia en runtime.

### 2. Workflow por fases, no por pasos numerados

**Decisión**: El workflow se define como una lista de fases con nombre y descripción, no pasos numerados rígidos.

```typescript
interface WorkflowPhase {
  name: string
  description: string
}
```

**Rationale**: El LLM no sigue pasos numerados al pie de la letra. Las fases con nombre le dan dirección sin forzar secuencia. Ejemplo de fase: `{ name: 'cotizar', description: 'Mostrar opciones y precio...' }` en vez de "Paso 3: Si el cliente quiere ver opciones...".

### 3. Identity usa los campos que el framework ya soporta

**Decisión**: Agregar `personality` y `emotions` a `identity()` usando `IMindsetIdentity`.

**Rationale**: El framework ya define estos campos. No hay razón para no usarlos. El bot actual suena genérico precisamente por omitirlos.

### 4. Configuración por defecto que reproduce el comportamiento actual

**Decisión**: `DefaultBusinessConfig` reproduce exactamente el comportamiento actual (ventas genéricas de productos físicos). `TortaBusinessConfig` es una implementación de ejemplo.

**Rationale**: Queremos que el refactor sea backward-compatible. Si alguien no configura nada, el bot se comporta igual que antes.

### 5. Registro en bootstrap, no en el mindset

**Decisión**: `BusinessConfig` se registra en el contenedor DI en `bootstrap.ts`. El mindset lo recibe por inyección de constructor.

**Rationale**: Sigue el patrón del framework. El mindset no debe saber de dónde viene su configuración.

## Risks / Trade-offs

- **[Risk] El LLM puede ignorar `personality`/`emotions`** → Mitigación: incluirlos también dentro del `context()` para reforzamiento. El `identity()` es metadata para el framework, pero el contexto es lo que el LLM lee en cada turno.
- **[Risk] Fases demasiado vagas pueden llevar al LLM a saltarse pasos** → Mitigación: cada fase tiene una descripción concreta que orienta al LLM. La fase "cerrar" menciona explícitamente "pedir confirmación antes de crear el pedido".
- **[Trade-off] Config en código vs config en BD** → Priorizamos simplicidad (código) sobre flexibilidad dinámica (BD). Si en el futuro se necesita cambiar el mindset sin redeploy, se migrará a BD en otro change.
- **[Risk] Refactorizar el mindset puede romper prompts existentes** → Mitigación: `DefaultBusinessConfig` reproduce el comportamiento actual. Los tests unitarios del mindset validan que los strings generados sean equivalentes.