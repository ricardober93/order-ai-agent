# Tasks: Enforce Strict TDD Gates

## Phase 1: Policy Baseline

### T1.1: Document TDD Standard
**Status**: 🔲 Pending
**Priority**: High
**Dependencies**: None

- [ ] Publicar política TDD estricta en documentación del proyecto
- [ ] Definir "Definition of Done" con evidencia de pruebas
- [ ] Definir casos permitidos de excepción y proceso de aprobación

**Acceptance Criteria**:
- Política visible y entendible por el equipo
- Definition of Done incluye RED-GREEN-REFACTOR
- Excepciones tienen formato estándar y responsable asignado

---

## Phase 2: CI Gates

### T2.1: Enforce Unit Test Gate
**Status**: 🔲 Pending
**Priority**: Critical
**Dependencies**: T1.1

- [ ] Configurar `Unit Tests` como required check en rama protegida
- [ ] Bloquear merge si `Unit Tests` no está en `success`

**Acceptance Criteria**:
- No es posible mergear con unit tests fallando
- PR requiere estado exitoso del check unitario

### T2.2: Enforce Integration Gate by Change Type
**Status**: 🔲 Pending
**Priority**: High
**Dependencies**: T2.1

- [ ] Definir matriz de cambios que requieren integración obligatoria
- [ ] Configurar regla para bloquear merge si integración requerida no corre/pasa
- [ ] Validar flujo para cambios en infraestructura/pagos/webhooks

**Acceptance Criteria**:
- Cambios sensibles no mergean sin integración exitosa
- Existe trazabilidad de por qué integración fue requerida/no requerida

---

## Phase 3: OpenSpec + PR Discipline

### T3.1: Add Test-First Requirement to OpenSpec Tasks
**Status**: 🔲 Pending
**Priority**: High
**Dependencies**: T1.1

- [ ] Actualizar plantillas/prácticas de tareas para incluir evidencia de test
- [ ] Requerir que cada tarea funcional declare pruebas asociadas

**Acceptance Criteria**:
- Tareas nuevas incluyen sección de pruebas obligatoria
- No se marca tarea como done sin evidencia verificable

### T3.2: PR Checklist for TDD
**Status**: 🔲 Pending
**Priority**: Medium
**Dependencies**: T1.1

- [ ] Crear checklist de PR con:
- [ ] "Test added first (RED)"
- [ ] "Implementation minimum (GREEN)"
- [ ] "Refactor without breaking tests"
- [ ] "CI required checks green"

**Acceptance Criteria**:
- Todos los PRs usan checklist TDD
- Revisores tienen criterio uniforme de aprobación

---

## Phase 4: Coverage and Gaps

### T4.1: Identify Missing High-Risk Tests
**Status**: 🔲 Pending
**Priority**: High
**Dependencies**: T2.1

- [ ] Inventariar módulos sin cobertura mínima (Payment, repositorios pendientes, integraciones)
- [ ] Priorizar backlog de pruebas por riesgo

**Acceptance Criteria**:
- Existe backlog priorizado de brechas de pruebas
- Módulos críticos tienen plan de cierre con fechas

### T4.2: Stabilize Flaky Integration Paths
**Status**: 🔲 Pending
**Priority**: Medium
**Dependencies**: T2.2

- [ ] Medir flakiness de integración
- [ ] Corregir inestabilidades que generan falsos negativos

**Acceptance Criteria**:
- Tasa de flakiness reducida a nivel aceptable acordado
- Integración bloqueante es confiable para decisiones de merge

---

## Summary

| Phase | Focus | Priority |
|-------|-------|----------|
| 1 | Política y DoD | High |
| 2 | Bloqueo CI/merge | Critical |
| 3 | Disciplina OpenSpec/PR | High |
| 4 | Brechas y estabilidad | Medium |
