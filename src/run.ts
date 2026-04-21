import {
  ChatAdapter,
  ChatRepository,
  container,
  Env,
  PgChatRepository,
  runRestControllers,
  runChatControllers,
  WabotChatAdapter,
} from '@wabot-dev/framework'
import { Pool } from 'pg'
import {
  BoldClient,
  BoldPaymentLinkService,
  BoldWebhookService,
  MockBoldClient,
} from './modules/payments/index.ts'
import { NotificationService } from './modules/notifications/application/NotificationService.ts'
import { NotificationTargets } from './modules/notifications/application/NotificationTargets.ts'
import { WhatsAppNotificationTransport } from './modules/notifications/infrastructure/WhatsAppNotificationTransport.ts'
import { OrderRepository } from './modules/orders/infrastructure/OrderRepository.ts'
import { OrderService } from './modules/orders/application/OrderService.ts'
import { BoldWebhookController } from './modules/payments/infrastructure/BoldWebhookController'
import {
  FileSystemStorageProvider,
  MediaConfig,
  MEDIA_STORAGE_PROVIDER,
  StorageProvider,
  SupabaseStorageProvider,
} from './modules/media/index.ts'
import './modules/catalog/index.ts'
import './modules/customers/index.ts'
import './modules/notifications/index.ts'
import './modules/orders/index.ts'
import './modules/admin/index.ts'
import './modules/payments/index.ts'
import './modules/scheduling/index.ts'
import './modules/bot-control/index.ts'
import { MetricsCollector } from './modules/metrics/application/MetricsCollector.ts'
import { MetricRepository } from './modules/metrics/infrastructure/MetricRepository.ts'

export type BotChannel = 'cmd' | 'whatsapp'

export function resolveBotChannel(
  env: Record<string, string | undefined> = process.env,
): BotChannel {
  return env.BOT_CHANNEL?.trim().toLowerCase() === 'whatsapp' ? 'whatsapp' : 'cmd'
}

export function requireWhatsAppBootstrap(
  env: Record<string, string | undefined> = process.env,
): string {
  const businessNumber = env.WHATSAPP_BUSINESS_NUMBER?.trim()
  if (!businessNumber) {
    throw new Error('BOT_CHANNEL=whatsapp requires WHATSAPP_BUSINESS_NUMBER')
  }
  return businessNumber
}

export async function resolveControllers(
  channel: BotChannel,
  env: Record<string, string | undefined> = process.env,
) {
  const { MyChatController } = await import('./controllers/MyChatController')
  const { ProdWhatsAppController } = await import('./controllers/ProdWhatsAppController')

  if (channel === 'whatsapp') {
    requireWhatsAppBootstrap(env)
    return [ProdWhatsAppController]
  }
  return [MyChatController]
}

async function boot() {
  const env = container.resolve(Env)
  const runtimeChannel = resolveBotChannel()

  if (runtimeChannel === 'whatsapp' && !env.requireString('WHATSAPP_BUSINESS_NUMBER')) {
    throw new Error('WHATSAPP_BUSINESS_NUMBER is required when BOT_CHANNEL=whatsapp')
  }

  container.registerInstance(
    Pool,
    new Pool({ connectionString: env.requireString('DATABASE_URL') }),
  )

  container.registerType(ChatAdapter, WabotChatAdapter)
  container.registerType(ChatRepository, PgChatRepository)
  container.registerType(MetricRepository, MetricRepository)
  container.registerType(MetricsCollector, MetricsCollector)
  const mediaConfig = container.resolve(MediaConfig)
  if (mediaConfig.storageProvider === MEDIA_STORAGE_PROVIDER.SUPABASE) {
    container.registerType(StorageProvider, SupabaseStorageProvider)
  } else {
    container.registerType(StorageProvider, FileSystemStorageProvider)
  }

  const boldClient = createBoldClient(env)
  const businessNumber = env.requireString('WHATSAPP_BUSINESS_NUMBER')
  const adminNumber = process.env.ADMIN_PHONE_NUMBER?.trim() || businessNumber
  const notificationTargets = new NotificationTargets(businessNumber, adminNumber)
  const notificationTransport = container.resolve(WhatsAppNotificationTransport)
  const notificationService = new NotificationService(notificationTransport, notificationTargets)
  const pool = container.resolve(Pool)
  const orderRepository = new OrderRepository(pool)
  const orderService = new OrderService(orderRepository, notificationService)
  const metricRepository = new MetricRepository(pool)
  const metricCollector = new MetricsCollector(metricRepository)
  const boldWebhookService = new BoldWebhookService(boldClient, orderService, metricCollector)
  const boldPaymentLinkService = new BoldPaymentLinkService(boldClient, orderRepository)

  container.registerInstance(MetricRepository, metricRepository)
  container.registerInstance(MetricsCollector, metricCollector)
  container.registerInstance(BoldWebhookService, boldWebhookService)
  container.registerInstance(BoldPaymentLinkService, boldPaymentLinkService)

  runRestControllers([BoldWebhookController])

  const controllers = await resolveControllers(runtimeChannel)
  runChatControllers(controllers)
}

function createBoldClient(env: Env): BoldClient | MockBoldClient {
  const apiKey = env.requireString('BOLD_API_KEY', { default: '' })
  const secretKey = env.requireString('BOLD_SECRET_KEY', { default: '' })

  if (apiKey && secretKey) {
    return new BoldClient({
      apiKey,
      secretKey,
    })
  }

  console.log('[Payment] Using mock Bold client (no credentials configured)')
  return new MockBoldClient()
}

boot()
