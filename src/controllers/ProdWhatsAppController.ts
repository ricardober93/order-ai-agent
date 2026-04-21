import { MyMindset } from '@/mindsets/MyMindset'
import { ChatEntrypoint } from '@/modules/chat-entrypoint'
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
    @chatBot(MyMindset) private bot: ChatBot,
    private entrypoint: ChatEntrypoint,
  ) {}

  @whatsApp(whatsappBusinessNumber)
  async onMessage(context: IReceivedMessage) {
    await this.entrypoint.handle(context, this.bot)
  }
}
