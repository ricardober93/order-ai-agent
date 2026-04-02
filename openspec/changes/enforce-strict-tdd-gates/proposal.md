# Propuesta: TDD Estricto con Bloqueo de Merge

## Resumen

Establecer TDD estricto como política obligatoria para todas las implementaciones del proyecto y bloquear merges cuando no se cumplan los criterios de pruebas definidos.

## Problema

Actualmente existen pruebas unitarias e integración, pero no hay una política transversal y exigible de "test-first". Además, parte de la verificación de integración depende de condiciones de entorno y puede no actuar como gate real en todos los casos.

## Objetivo

Garantizar que cada cambio funcional llegue con pruebas primero, verificables en CI, y que no sea posible fusionar cambios que rompan o evadan ese estándar.

## Alcance

### Incluido
- Definir política TDD obligatoria para dominio, aplicación e infraestructura.
- Definir gates de CI y reglas de merge obligatorias.
- Definir criterios explícitos de aceptación por tipo de cambio.
- Integrar la política en el flujo OpenSpec (tareas y definición de completado).

### Excluido
- Reescribir todo el código legacy en una sola iteración.
- Alcanzar cobertura 100% de forma inmediata.

## Política Decidida

1. Todo cambio funcional debe iniciar con una prueba que falle (RED).
2. No se considera completada una tarea sin evidencia de pruebas asociadas.
3. Ningún PR se aprueba si no ejecuta exitosamente los gates requeridos.
4. Los bypass manuales quedan restringidos a emergencias documentadas.

## Métricas Iniciales

- 100% de PRs con ejecución exitosa de gates requeridos.
- 0 merges a `main` con tests fallando.
- 100% de cambios de dominio/aplicación con test unitario asociado.

## Riesgos y Mitigaciones

| Riesgo | Mitigación |
|--------|-----------|
| Menor velocidad inicial | Plantillas de PR y checklist TDD |
| Flakiness en integración | Reintentos controlados + estabilización priorizada |
| Resistencia al cambio | Definición clara de excepciones y roll-out por fases |

## Criterio de Éxito

El repositorio impide mergear cambios sin pruebas adecuadas y el equipo adopta de manera consistente ciclo RED-GREEN-REFACTOR.
