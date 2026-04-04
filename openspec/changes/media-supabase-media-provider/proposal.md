# Propuesta: Media storage provider con Supabase

## Why

El modulo `media` ya tiene una abstraccion util para storage, pero hoy el MVP solo opera con filesystem local. Eso sirve para desarrollo, pero limita el salto a produccion y obliga a cambiar el modulo otra vez cuando necesitemos un bucket real. Queremos dejar el selector de proveedor listo ahora, con una implementacion simple, para poder usar local o Supabase sin tocar la logica de negocio de `ImageService`.

## What Changes

- Introducir un selector de proveedor de storage para `media`: `local` o `supabase`.
- Mantener filesystem como proveedor por defecto para desarrollo y pruebas rapidas.
- Agregar un proveedor de Supabase que escriba y borre objetos en un bucket publico.
- Mantener `ImageService` como capa agnostica del proveedor, con la misma API actual.
- Agregar variables de entorno para configurar Supabase sin exponer credenciales en el codigo.
- Definir un bucket sugerido para el MVP: `wabot-media-3a3058`.
- Agregar pruebas de integracion para el provider de Supabase contra un bucket real, con skip automatico cuando falten credenciales.
- Documentar el contrato operativo de configuracion para local y Supabase.

## Capabilities

### New Capabilities

- `media-storage-provider-selection`: seleccion de storage local o Supabase para assets de producto.
- `supabase-media-storage`: escritura, borrado y verificacion de assets usando Supabase Storage.

### Modified Capabilities

- `media`: ahora puede operar con mas de un backend de storage sin cambiar el contrato de uso.

## Impact

- `src/modules/media/application/MediaConfig.ts`
- `src/modules/media/application/StorageProvider.ts`
- nuevo provider Supabase en `src/modules/media/infrastructure/`
- bootstrap o wiring del container para elegir provider por entorno
- `README.md`
- `/.env.example`
- pruebas unitarias e integracion de `media`
- documentacion de OpenSpec para el contrato de storage

