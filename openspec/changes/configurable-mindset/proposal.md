## Why

El mindset actual (`MyMindset`) está acoplado al contexto de "ventas por WhatsApp de productos físicos" pero sin personalidad, sin fases conversacionales y sin reglas de negocio específicas. El chat real con un vendedor de tortas mostró que las conversaciones no siguen un flujo e-commerce lineal: hay cotización, anticipo 50%, personalización post-pago y un tono vecinal informal. El framework ya soporta `personality` y `emotions` en `IMindsetIdentity`, pero no los usamos. Necesitamos un mindset con estructura reutilizable y contenido configurable por negocio.

## What Changes

- Refactorizar `MyMindset` para que `context()`, `identity()`, `skills()` y `limits()` se alimenten de una configuración de negocio inyectable (`BusinessConfig`)
- Reescribir `workflow()` como fases flexibles (descubrir, cotizar, cerrar, personalizar, seguir) en vez de 15 pasos secuenciales rígidos
- Agregar `personality` y `emotions` a `identity()` usando los campos que el framework ya soporta
- Crear un contrato `BusinessConfig` con los campos configurables: descripción del negocio, tono, reglas, capacidades
- Proporcionar una implementación por defecto de `BusinessConfig` con los datos actuales (ventas genéricas) y una segunda implementación para tortas como ejemplo validado contra el chat real

## Capabilities

### New Capabilities
- `mindset-config`: contrato y proveedor de configuración de negocio para el mindset, incluyendo descripción, personalidad, fases de flujo conversacional y reglas de negocio

### Modified Capabilities
- `operational-readiness`: el mindset pasa a depender de `BusinessConfig` inyectado en vez de strings hardcodeados, lo que cambia cómo se inicializa el bot

## Impact

- `src/mindsets/MyMindset.ts`: refactor completo — los métodos dejan de retornar strings hardcodeados y leen de `BusinessConfig`
- Nuevo archivo `src/mindsets/BusinessConfig.ts`: contrato + implementación por defecto
- `src/bootstrap.ts` o `src/run.ts`: registro del `BusinessConfig` en el contenedor DI
- Tests existentes de mindset: pueden necesitar ajuste si validan strings específicos