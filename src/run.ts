import { container, Env, type BotChannel as FrameworkBotChannel } from '@wabot-dev/framework'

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
