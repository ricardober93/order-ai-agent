# Diseño Técnico: Política TDD Estricta y Gating

## Principios

1. **Test-first obligatorio**: RED antes de GREEN para todo cambio funcional.
2. **Gates determinísticos**: el merge depende de checks reproducibles.
3. **Trazabilidad**: cada tarea OpenSpec debe declarar su evidencia de test.
4. **Excepciones mínimas**: solo incidentes críticos con registro explícito.

## Modelo de Gating

```
Change -> Tests Added/Updated -> CI Checks -> Branch Protection -> Merge
```

## Tipos de Cambio y Evidencia Requerida

| Tipo de cambio | Evidencia mínima obligatoria |
|----------------|------------------------------|
| Domain logic | Unit tests (reglas, invariantes, errores) |
| Application service | Unit tests (casos felices + errores + bordes) |
| Infrastructure DB/API | Integration tests (persistencia, contrato externo) |
| Flujos end-to-end críticos | E2E/escenario validado en entorno definido |

## Reglas de Completado (Definition of Done)

Una tarea queda "done" solo si:

1. Existe prueba nueva/actualizada que captura el comportamiento.
2. La prueba falla antes del cambio (RED) y pasa después (GREEN).
3. El pipeline requerido para ese tipo de cambio pasa en CI.
4. El criterio de aceptación de la tarea referencia explícitamente sus pruebas.

## Reglas de CI y Merge

### Required checks (objetivo)
- `Unit Tests`
- `Integration Tests (Neon)` (cuando aplique por tipo de cambio)
- `Typecheck/Build` (si está definido como gate)

### Branch protection
- Requerir checks en estado `success` para merge.
- Requerir PR (sin pushes directos a `main`).
- Deshabilitar bypass salvo rol de emergencia documentado.

## Tratamiento de Integración Condicional

Cuando un check depende de secretos/entorno:

1. Debe existir política explícita de cuándo es obligatorio.
2. Si el cambio toca infraestructura/pagos/webhooks, integración debe ejecutarse.
3. Si no puede ejecutarse por entorno, el PR no se cierra como completo sin evidencia equivalente en entorno válido.

## Excepciones

Se permite excepción temporal únicamente para:
- Incidente de producción crítico.
- Ventana de recuperación operativa.

Requisitos:
- Issue/postmortem enlazado.
- Plan de remediación con fecha.
- Follow-up obligatorio para restaurar gate.

## Roll-out Propuesto

1. Formalizar política en OpenSpec y checklist de PR.
2. Activar required checks para unit tests.
3. Activar gating estricto de integración para módulos sensibles (payments, webhooks, repositorios críticos).
4. Expandir cobertura de gating al resto del repositorio.
