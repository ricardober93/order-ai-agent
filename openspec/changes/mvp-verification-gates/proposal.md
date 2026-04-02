# Propuesta: MVP Verification Gates

## Why

El MVP ya tiene una superficie de negocio amplia, pero la evidencia de que un cambio es seguro sigue dependiendo de contexto humano: algunas rutas requieren Neon, otras tocan pagos o webhooks y otras solo necesitan typecheck y unit tests. Hace falta una propuesta que explicite los gates de verificacion del MVP y cuando son obligatorios.

## What Changes

- Definir una matriz simple de gates por tipo de cambio para el MVP.
- Exigir `tsc`, unit tests y, cuando corresponda, integration tests con Neon para cambios sensibles.
- Documentar que pagos, webhooks, persistencia y cambios de runtime criticos requieren evidencia de integracion.
- Referenciar esta politica desde el checklist operativo y el flujo de OpenSpec.

## Capabilities

### New Capabilities
- `verification-gates`: Politica de evidencia minima para considerar listo un cambio del MVP, incluyendo cuando la integracion con Neon es obligatoria.

### Modified Capabilities
- None

## Impact

- Documentacion de OpenSpec para gates de verificacion
- Checklist operativo del MVP
- Flujo de aceptacion de cambios sensibles del repositorio
