import { MyMindset } from '@/mindsets/MyMindset'
import { chatBot, ChatBot, chatController, type IReceivedMessage, whatsApp } from '@wabot-dev/framework'

const whatsappBusinessNumber = process.env.WHATSAPP_BUSINESS_NUMBER?.trim() ?? ''

@chatController()
export class MyWhatsappChatController {
  constructor(@chatBot(MyMindset) private myBot: ChatBot) {}

  @whatsApp({ number: whatsappBusinessNumber })
  async onMessage(context: IReceivedMessage) {
    await this.myBot.sendMessage(context.message, async (replyMessage) => {
      await context.reply(replyMessage)
    })
  }
}
