import { MyMindset } from '@/mindsets/MyMindset'
import { ChatEntrypoint } from '@/modules/chat-entrypoint'
import {
  chatBot,
  ChatBot,
  chatController,
  telegram,
  whatsApp,
  type IReceivedMessage,
} from '@wabot-dev/framework'

const whatsappBusinessNumber = process.env.WHATSAPP_BUSINESS_NUMBER ?? ''

@chatController()
export class ProdWhatsAppController {
  constructor(
    @chatBot(MyMindset) private bot: ChatBot,
    private entrypoint: ChatEntrypoint,
  ) {}

  @telegram({ botToken: process.env.TELEGRAM_BOT_TOKEN! })
  async onMessage(context: IReceivedMessage) {
    await this.entrypoint.handle(context, this.bot)
  }
}
