import { MyMindset } from '@/mindsets/MyMindset'
import { ChatEntrypoint } from '@/modules/chat-entrypoint'
import { chatBot, ChatBot, chatController, cmd, type IReceivedMessage } from '@wabot-dev/framework'

@chatController()
export class MyChatController {
  constructor(
    @chatBot(MyMindset) private bot: ChatBot,
    private entrypoint: ChatEntrypoint,
  ) {}

  @cmd()
  async onMessage(context: IReceivedMessage) {
    await this.entrypoint.handle(context, this.bot)
  }
}
