# ADR 0002: Mindset configurable mediante inyección de BusinessConfig

## Status

Accepted

## Context

El mindset actual (`MyMindset`) retorna strings hardcodeados en cada método (`context()`, `identity()`, `workflow()`, `skills()`, `limits()`). Esto funciona para un solo negocio pero:

- No permite reutilizar la estructura para otros tipos de negocio
- El workflow usa 15 pasos secuenciales que no reflejan el flujo real de encargues (cotización → anticipo → personalización post-pago)
- El framework ya soporta campos `personality` y `emotions` en `IMindsetIdentity`, pero no los usamos

El equipo quiere un mindset que sea:

1. **Estructura reusable** — misma estructura de métodos para cualquier negocio
2. **Contenido configurable** — cada negocio define su propia descripción, personalidad, fases y reglas

## Decision

Usaremos un contrato `BusinessConfig` inyectable via el sistema de DI del framework:

1. **Interfaz `BusinessConfig`** con campos configurables:
   - `description`: descripción del negocio
   - `personality`: tono de voz (ej: "Cercano, vecinal, confiable")
   - `emotions`: estilo emocional (ej: "Entusiasta, paciente, servicial")
   - `workflowPhases`: fases del flujo conversacional
   - `skills`: capacidades del bot
   - `limits`: reglas de negocio

2. **MyMindset recibe BusinessConfig por inyección de constructor** y usa esos valores para construir los prompts.

3. **Workflow por fases, no por pasos numerados**:

   ```
   - descubrir: detectar la necesidad del cliente
   - cotizar: mostrar opciones y precio
   - cerrar: confirmar detalle y método de pago
   - personalizar: refinamientos post-venta (sabores, rellenos, etc.)
   - seguir: estado y seguimiento
   ```

4. **BusinessConfig se registra en bootstrap.ts**:
   - `DefaultBusinessConfig`: reproduce el comportamiento actual (backward-compatible)
   - `TortaBusinessConfig`: ejemplo específico para un negocio de tortas

## Consequences

### Positive

- Un solo código de MyMindset sirve para múltiples negocios
- El tono y personalidad son configurables sin cambiar código del bot
- Las fases flexibles permiten flujos de encargue (anticipo 50%, personalización post-pago)
- Backward-compatible: `DefaultBusinessConfig` reproduce el comportamiento actual

### Tradeoffs

- Configuración en código (no en BD) — requiere redeploy para cambiar el negocio
- El LLM puede no seguir las fases estrictamente — se mitiga con descripciones concretas

### Implementation Notes

- `src/mindsets/BusinessConfig.ts`: interfaz + implementaciones
- `src/mindsets/MyMindset.ts`: refactor para usar inyección
- `src/bootstrap.ts`: registro de `BusinessConfig` en el contenedor DI
- Variable `BUSINESS_CONFIG` para seleccionar configuración por defecto

## Related

- `src/mindsets/MyMindset.ts`
- `src/modules/sales-assistant/SalesAssistantModule.ts`
- `docs/mindset-configuration.md`
