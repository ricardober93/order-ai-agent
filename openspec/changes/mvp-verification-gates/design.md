# Diseno Tecnico: Gates de Verificacion del MVP

## Context

El repositorio ya tiene una politica general de TDD estricto en otro change de OpenSpec, pero eso no cubre por completo la decision operativa de cuando un cambio del MVP necesita evidencia de integracion adicional. Esta propuesta formaliza la capa de gates de verificacion especificamente para el MVP.

## Goals / Non-Goals

**Goals:**
- Definir un criterio claro para decidir que pruebas son obligatorias segun el tipo de cambio.
- Hacer explicito cuando Neon/integracion es parte de la evidencia minima.
- Reducir ambiguedad para cambios sensibles en pagos, webhooks y persistencia.

**Non-Goals:**
- Reemplazar la politica TDD ya existente.
- Implementar branch protection o configuracion de CI en esta iteracion.
- Cambiar la logica de negocio.

## Decisions

- La politica se expresara como una matriz corta por tipo de cambio.
  - Alternativa considerada: una lista larga de excepciones por modulo.
  - Razon: una matriz es mas facil de aplicar y revisar en PRs.
- Los cambios sensibles requeriran integracion aunque el cambio tambien tenga unit tests.
  - Alternativa considerada: confiar solo en unit tests cuando la suite local pase.
  - Razon: pagos, webhooks y persistencia ya demostraron depender de entorno real.
- La documentacion de gates vivira en OpenSpec y se resumira en el README.
  - Alternativa considerada: documentar solo en CI.
  - Razon: el gate necesita estar visible antes de llegar al pipeline.

## Risks / Trade-offs

- [Risk] El gate puede frenar cambios pequenos si se interpreta demasiado amplio. -> Mitigation: limitar la obligatoriedad de integracion a cambios sensibles.
- [Risk] La integracion puede no correr por falta de entorno. -> Mitigation: documentar prerequisites y no marcar el cambio como completo sin evidencia valida.
- [Risk] La politica puede duplicar otras reglas del proyecto. -> Mitigation: mantener esta propuesta enfocada en evidencia minima del MVP y no en disciplina de desarrollo general.

## Migration Plan

1. Publicar la matriz de gates y enlazarla desde la documentacion operativa.
2. Alinear los cambios sensibles con los gates requeridos.
3. Reforzar el checklist de PR o CI si la politica necesita enforcement tecnico despues.

## Open Questions

- Si en el futuro la politica debe convertirse en enforcement de CI, eso deberia salir de esta propuesta como un change separado.
