# Diseno Tecnico: Readiness Operativa del MVP

## Context

El repositorio ya expone el runtime principal, la orquestacion conversacional y varias integraciones de negocio, pero la experiencia de operador nuevo depende de explorar el codigo. La meta es convertir el conocimiento disperso en una entrada unica de operacion.

## Goals / Non-Goals

**Goals:**
- Dar una guia de arranque clara y corta para el MVP.
- Hacer visible el contrato de entorno real del sistema.
- Explicar como obtener y decidir las variables Bold sin depender de conocimiento tacito.
- Documentar los chequeos minimos para validar que el bot quedo listo.

**Non-Goals:**
- Cambiar la logica de negocio.
- Introducir nuevos comandos, canales o features.
- Reescribir el pipeline de CI.

## Decisions

- El `README.md` de raiz sera la puerta de entrada operativa.
  - Alternativa considerada: documentacion solo en `docs/`.
  - Razon: el repositorio necesita una entrada obvia y facil de encontrar para operadores y revisores.
- `/.env.example` sera el inventario canonical de variables de entorno.
  - Alternativa considerada: mantener solo notas en el codigo.
  - Razon: el contrato de arranque debe poder copiarse y rellenarse sin buscar archivos.
- La guia de Bold separara lo que se obtiene de Bold de lo que define el equipo.
  - Credenciales Bold: `BOLD_API_KEY` y `BOLD_SECRET_KEY`.
  - Configuracion tecnica: `BOLD_BASE_URL` y `BOLD_WEBHOOK_SIGNATURE_HEADER`.
  - Variables del negocio: `BOLD_CALLBACK_URL` y, como respaldo local, `PUBLIC_BASE_URL`.
  - Razon: evita confundir secretos del proveedor con URLs operativas que pertenecen al despliegue.
- La verificacion minima se documentara como una secuencia corta y repetible.
  - Alternativa considerada: dejar la verificacion distribuida entre tests y notas.
  - Razon: el checklist debe ser ejecutable por una persona nueva.

## Risks / Trade-offs

- [Risk] La documentacion puede desalinearse si cambian variables o comandos. -> Mitigation: actualizar README y `.env.example` junto con cualquier cambio de runtime.
- [Risk] Un README demasiado largo puede dejar de usarse. -> Mitigation: mantenerlo orientado a operacion, con solo los comandos y variables que realmente importan.
- [Risk] El origen de las variables Bold puede quedar ambiguo entre el proveedor y el despliegue. -> Mitigation: documentar una tabla de origen por variable y un flujo de obtencion paso a paso.
- [Risk] La verificacion manual puede seguir siendo olvidada. -> Mitigation: dejar la secuencia explicitada y referenciada desde la propuesta OpenSpec.

## Migration Plan

1. Publicar el README y el contrato de entorno.
2. Publicar la guia de obtencion de variables Bold y validar que cada una tiene origen claro.
3. Validar que cada variable listada existe en el codigo o tiene fallback real.
4. Usar la guia como base para los primeros despliegues o sesiones de prueba.

## Open Questions

- Si mas adelante conviene extraer un script de bootstrap, debera convertirse en una propuesta OpenSpec separada.
- Si el proveedor Bold cambia su modelo de autenticacion o nombres de header, la guia debera actualizarse con la fuente oficial correspondiente.
