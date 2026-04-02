import {
  ChatAdapter,
  ChatRepository,
  container,
  WabotChatAdapter,
  PgChatRepository,
  runRestControllers,
  runChatControllers,
  Env,
} from '@wabot-dev/framework'
import { MyChatController } from './controllers/MyChatController'
import { ProdWhatsAppController } from './controllers/ProdWhatsAppController'
import './modules/catalog/index.ts'
import './modules/customers/index.ts'
import './modules/notifications/index.ts'
import './modules/orders/index.ts'
import { StorageProvider, FileSystemStorageProvider } from './modules/media/index.ts'
import './modules/admin/index.ts'
import './modules/payments/index.ts'
import { BoldWebhookController } from './modules/payments/infrastructure/BoldWebhookController'
import './modules/scheduling/index.ts'
import { Pool } from 'pg'
const env = container.resolve(Env)
const runtimeChannel = (process.env.BOT_CHANNEL ?? 'cmd').toLowerCase()

if (runtimeChannel === 'whatsapp' && !env.requireString('WHATSAPP_BUSINESS_NUMBER')) {
  throw new Error('WHATSAPP_BUSINESS_NUMBER is required when BOT_CHANNEL=whatsapp')
}

container.registerInstance(Pool, new Pool({ connectionString: env.requireString('DATABASE_URL') }))

container.registerType(ChatAdapter, WabotChatAdapter)
container.registerType(ChatRepository, PgChatRepository)
container.registerType(StorageProvider, FileSystemStorageProvider)

runRestControllers([BoldWebhookController])

if (runtimeChannel === 'whatsapp') {
  runChatControllers([ProdWhatsAppController])
} else {
  runChatControllers([MyChatController])
}
