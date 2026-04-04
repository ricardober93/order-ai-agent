import {
  ChatAdapter,
  ChatRepository,
  container,
  Env,
  EnvWhatsAppRepository,
  PgChatRepository,
  runRestControllers,
  runChatControllers,
  WabotChatAdapter,
  WhatsAppRepository,
} from '@wabot-dev/framework'
import { Pool } from 'pg'
import { MyChatController } from './controllers/MyChatController.ts'
import { BoldWebhookController } from './controllers/BoldWebhookController.ts'
import { BoldClient, BoldPaymentLinkService, BoldWebhookService } from './modules/payments/index.ts'
import { NotificationService } from './modules/notifications/application/NotificationService.ts'
import { NotificationTargets } from './modules/notifications/application/NotificationTargets.ts'
import { NotificationTransport } from './modules/notifications/application/NotificationTransport.ts'
import { WhatsAppNotificationTransport } from './modules/notifications/infrastructure/WhatsAppNotificationTransport.ts'
import { OrderRepository } from './modules/orders/infrastructure/OrderRepository.ts'
import { OrderService } from './modules/orders/application/OrderService.ts'
import {
  FileSystemStorageProvider,
  MediaConfig,
  MEDIA_STORAGE_PROVIDER,
  StorageProvider,
  SupabaseStorageProvider,
} from './modules/media/index.ts'

export type BotChannel = 'cmd' | 'whatsapp'

export function resolveBotChannel(env: Record<string, string | undefined> = process.env): BotChannel {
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
  if (channel === 'whatsapp') {
    requireWhatsAppBootstrap(env)
    const { MyWhatsappChatController } = await import('./controllers/MyWhatsappChatController.ts')
    return [MyWhatsappChatController]
  }

  return [MyChatController]
}

export async function bootstrapApp(env: Record<string, string | undefined> = process.env): Promise<void> {
  const appEnv = container.resolve(Env)
  const pool = new Pool({ connectionString: appEnv.requireString('DATABASE_URL') })
  container.registerInstance(Pool, pool)
  container.registerType(ChatAdapter, WabotChatAdapter)
  container.registerType(ChatRepository, PgChatRepository)
  container.registerType(WhatsAppRepository, EnvWhatsAppRepository)
  const mediaConfig = container.resolve(MediaConfig)
  if (mediaConfig.storageProvider === MEDIA_STORAGE_PROVIDER.SUPABASE) {
    container.registerType(StorageProvider, SupabaseStorageProvider)
  } else {
    container.registerType(StorageProvider, FileSystemStorageProvider)
  }

  const channel = resolveBotChannel(env)
  const controllers = await resolveControllers(channel, env)
  runChatControllers(controllers)

  if (shouldEnableBoldWebhook(env)) {
    const businessNumber = requireWhatsAppBootstrap(env)
    const adminNumber = env.ADMIN_PHONE_NUMBER?.trim() || businessNumber
    const notificationTargets = new NotificationTargets(businessNumber, adminNumber)
    const notificationTransport = container.resolve(WhatsAppNotificationTransport)
    const notificationService = new NotificationService(
      notificationTransport,
      notificationTargets,
    )
    const orderRepository = new OrderRepository(pool)
    const orderService = new OrderService(orderRepository, notificationService)
    const boldClient = new BoldClient({
      apiKey: env.BOLD_API_KEY?.trim() || appEnv.requireString('BOLD_API_KEY'),
      secretKey: env.BOLD_SECRET_KEY?.trim() || appEnv.requireString('BOLD_SECRET_KEY'),
      baseUrl: env.BOLD_BASE_URL?.trim() || undefined,
    })
    const boldWebhookService = new BoldWebhookService(boldClient, orderService)
    const boldPaymentLinkService = new BoldPaymentLinkService(boldClient, orderRepository)

    container.registerInstance(BoldWebhookService, boldWebhookService)
    container.registerInstance(BoldPaymentLinkService, boldPaymentLinkService)

    runRestControllers([BoldWebhookController])
  }
}

function shouldEnableBoldWebhook(env: Record<string, string | undefined> = process.env): boolean {
  return Boolean(env.BOLD_API_KEY?.trim() && env.BOLD_SECRET_KEY?.trim())
}
