import { singleton, type ChatBot, type IReceivedMessage } from '@wabot-dev/framework'
import { AdminCommandService } from '../../admin'
import { CustomerService } from '../../customers'
import { BusinessHoursGuard } from '../../scheduling'
import { BotControlGuard, BotDisabledError } from '../../bot-control'
import { BusinessHoursError } from '../../shared/errors'

@singleton()
export class ChatEntrypoint {
  constructor(
    private readonly adminService: AdminCommandService,
    private readonly botControlGuard: BotControlGuard,
    private readonly customerService: CustomerService,
    private readonly businessHoursGuard: BusinessHoursGuard,
  ) {}

  async handle(context: IReceivedMessage, bot: ChatBot): Promise<void> {
    const fallback = 'Te ayudo a ver productos, armar tu pedido y pagar por WhatsApp.'
    const text = context.message.text
    const senderId = context.message.senderId

    // 1. Admin commands bypass everything
    const adminReply = await this.adminService.handle(text, senderId)
    if (adminReply !== null) {
      await context.reply({ text: adminReply })
      return
    }

    // 2. Bot-control guard (silence if disabled)
    try {
      await this.botControlGuard.assertEnabled()
    } catch (error) {
      if (error instanceof BotDisabledError) {
        return
      }
      throw error
    }

    // 3. Customer resolution
    await this.customerService.resolveOrCreateFromSender(senderId)

    // 4. Business-hours guard
    try {
      await this.businessHoursGuard.assertCanSell()
    } catch (error) {
      if (error instanceof BusinessHoursError) {
        await context.reply({ text: this.businessHoursGuard.formatClosedMessage(error) })
        return
      }
      throw error
    }

    // 5. LLM flow
    await bot.sendMessage(context.message, async (replyMessage) => {
      await context.reply(replyMessage ?? { text: fallback })
    })
  }
}
