import {
  container,
  Env,
  Logger,
  runRestControllers,
  runChatControllers,
  ChatAdapter,
  ChatRepository,
  PgChatRepository,
  ChatMemory,
  PgChatMemory,
  Locker,
  PgLocker,
  OpenaiChatAdapter,
  setupErrorHandlers,
} from '@wabot-dev/framework'
import { Pool } from 'pg'
import { buildInfra } from './infrastructure/index.ts'
import { seedCatalog } from './modules/catalog/seed/CatalogSeed.ts'
import { BoldWebhookController } from './modules/payments/controllers/BoldWebhookController.ts'
import { ProdWhatsAppController } from './controllers/ProdWhatsAppController.ts'

const logger = new Logger('app:bootstrap')

setupErrorHandlers({
  logger,
  exitOnUncaughtException: false,
  exitOnUnhandledRejection: false,
})

const env = container.resolve(Env)

// Database
container.registerInstance(Pool, new Pool({ connectionString: env.requireString('DATABASE_URL') }))

// Chat infrastructure
container.registerType(ChatAdapter, OpenaiChatAdapter)
container.registerType(ChatMemory, PgChatMemory)
container.registerType(Locker, PgLocker)
container.registerType(ChatRepository, PgChatRepository)

// Build infrastructure (repositories, services, guards)
const infra = buildInfra(env)

// Register for DI
container.registerInstance('Infra', infra)

seedCatalog()

runRestControllers([BoldWebhookController])
runChatControllers([ProdWhatsAppController])