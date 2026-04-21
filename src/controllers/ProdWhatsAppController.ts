import { MyMindset } from '@/mindsets/MyMindset'
import { BusinessHoursError } from '@/modules/shared/errors'
import { BusinessHoursGuard } from '@/modules/scheduling'
import { BotControlGuard, BotDisabledError } from '@/modules/bot-control'
import { AdminCommandService } from '@/modules/admin'
import { CustomerService } from '@/modules/customers'
import {
  chatBot,
  ChatBot,
  chatController,
  whatsApp,
  type IReceivedMessage,
} from '@wabot-dev/framework'

const whatsappBusinessNumber = process.env.WHATSAPP_BUSINESS_NUMBER ?? ''

@chatController()
export class ProdWhatsAppController {
  constructor(
    @chatBot(MyMindset) private myBot: ChatBot,
    private adminCommandService: AdminCommandService,
    private customerService: CustomerService,
    private businessHoursGuard: BusinessHoursGuard,
    private botControlGuard: BotControlGuard,
  ) {}

  @whatsApp(whatsappBusinessNumber)
  async onMessage(context: IReceivedMessage) {
    const fallback = 'Te ayudo a ver productos, armar tu pedido y pagar por WhatsApp.'
    const text = context.message.text
    const senderId = context.message.senderId
    const adminReply = await this.adminCommandService.handle(text, senderId)
    if (adminReply !== null) {
      await context.reply({ text: adminReply })
      return
    }

    try {
      await this.botControlGuard.assertEnabled()
    } catch (error) {
      if (error instanceof BotDisabledError) {
        return
      }
      throw error
    }

    await this.customerService.resolveOrCreateFromSender(senderId)

    try {
      await this.businessHoursGuard.assertCanSell()
    } catch (error) {
      if (error instanceof BusinessHoursError) {
        await context.reply({ text: this.businessHoursGuard.formatClosedMessage(error) })
        return
      }
      throw error
    }

    await this.myBot.sendMessage(context.message, async (replyMessage) => {
      await context.reply(replyMessage ?? { text: fallback })
    })
  }
}
