# Propuesta: Readiness operativa del MVP

## Why

El MVP ya tiene la mayor parte de la logica de negocio implementada, pero la entrada operativa sigue siendo dispersa: el contrato de entorno vive en el codigo, el arranque no esta documentado en un solo lugar y la verificacion minima depende de conocimiento tacito. Hace falta una guia unica para que otro operador pueda levantar y validar el sistema sin leer todo el repositorio.

## What Changes

- Agregar un `README.md` de raiz con arranque local, comandos, dependencias externas y flujo minimo de validacion.
- Completar `/.env.example` con las variables reales del runtime y sus valores por defecto o condicion de uso.
- Documentar el uso de `cmd` y `whatsapp` como canales de entrada con sus requisitos operativos.
- Agregar una guia breve para obtener las variables de Bold: credenciales, callback URL y header de firma del webhook.
- Documentar la secuencia de verificacion del MVP: typecheck, unit tests, integration tests y smoke flow de ventas.

## Capabilities

### New Capabilities
- `operational-readiness`: Documentacion operativa del MVP para arrancar, verificar y transferir el bot sin conocimiento previo del codigo.
- `bold-env-setup`: Guia operativa para obtener y configurar las variables necesarias para la integracion con Bold.

### Modified Capabilities
- None

## Impact

- `README.md`
- `/.env.example`
- Documentacion de OpenSpec asociada al arranque y verificacion del MVP
