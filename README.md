# Order AI Agent

Bot de ventas por WhatsApp para mostrar catalogo, armar pedidos, cobrar con Bold y dar seguimiento operativo a la venta.

## Arranque rapido

1. Copia el ejemplo de variables de entorno:
   ```bash
   cp .env.example .env
   ```
2. Completa las variables obligatorias para tu entorno.
3. Instala dependencias:
   ```bash
   npm install
   ```
4. Inicia el modo local por defecto:
   ```bash
   npm run dev
   ```
5. Inicia el canal de WhatsApp cuando ya tengas el numero y credenciales listas:
   ```bash
   BOT_CHANNEL=whatsapp npm run dev
   ```

## Comandos utiles

- `npm run dev`: arranca el bot en modo local (`cmd`) por defecto.
- `npm run build`: valida TypeScript y genera `dist/`.
- `npm run start`: ejecuta el build compilado.
- `npm run tsc`: solo typecheck.
- `npm run test:unit`: ejecuta la suite unitaria.
- `npm run test:integration:neon`: ejecuta integracion contra Neon cuando existe `NEON_TEST_DATABASE_URL`.
- `npm run test:ci`: corre unit + integration.
- `npm run fmt:check`: valida formato con Prettier.

## Contrato de entorno

Variables que el runtime usa hoy:

| Variable | Requerida | Uso |
| --- | --- | --- |
| `DATABASE_URL` | Si | Conexion principal a Postgres para el bot. |
| `WABOT_LLM_URL` | Si | Endpoint del proveedor LLM. |
| `WABOT_API_KEY` | Si | Credencial para el proveedor LLM. |
| `BOT_CHANNEL` | No | Canal de entrada. `cmd` por defecto, `whatsapp` para produccion. |
| `WHATSAPP_BUSINESS_NUMBER` | Solo con `BOT_CHANNEL=whatsapp` | Numero de negocio usado por el canal de WhatsApp. |
| `NEON_TEST_DATABASE_URL` | Solo para integracion | Conexion aislada para la suite de integracion. |
| `ADMIN_PHONE_NUMBERS` | Recomendado | Lista separada por comas de telefonos autorizados para `@admin`. |
| `ADMIN_PHONE_NUMBER` | Opcional | Numero destino para notificaciones administrativas. |
| `ADMIN_PHONE` | Opcional | Fallback adicional para notificaciones administrativas. |
| `BOLD_CALLBACK_URL` | Opcional | URL de callback para generar links Bold. |
| `PUBLIC_BASE_URL` | Opcional | Fallback para Bold callback y algunos flujos publicos. |
| `MEDIA_STORAGE_DIR` | No | Carpeta local para media, por defecto `uploads/media`. |
| `MEDIA_PUBLIC_BASE_URL` | No | Base URL publica para media, por defecto `http://localhost:3000/media`. |
| `MEDIA_MAX_FILE_SIZE_BYTES` | No | Tamano maximo de archivo, por defecto `5242880`. |
| `MEDIA_ALLOWED_MIME_TYPES` | No | MIME types permitidos para imagenes. |

Notas:

- Si no defines `BOLD_CALLBACK_URL`, el flujo usa `PUBLIC_BASE_URL` o el `callbackUrl` enviado por la conversacion.
- `NEON_TEST_DATABASE_URL` es necesario para correr la suite de integracion completa; sin ella algunos tests se saltan.
- `ADMIN_PHONE_NUMBERS` puede ir vacio, pero si no lo configuras los comandos `@admin` no quedaran habilitados.

## Validacion minima antes de un cambio

1. `npm run tsc`
2. `npm run test:unit`
3. `npm run test:integration:neon` con `NEON_TEST_DATABASE_URL`
4. Arranque local en `cmd`
5. Arranque local en `whatsapp`
6. Recorrido manual: catalogo -> carrito -> pedido -> link Bold -> webhook -> pedido pagado

Nota: la suite hoy emite un warning conocido de `punycode` desde dependencias del runtime. No bloquea la ejecucion, pero conviene tenerlo en mente al leer la salida de tests.

## OpenSpec

Esta base ya tiene propuestas de OpenSpec para mantener el MVP trazable:

- `openspec/changes/mvp-operational-readiness`
- `openspec/changes/mvp-verification-gates`
- `openspec/changes/whatsapp-order-bot`
