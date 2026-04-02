import { singleton, WhatsAppSenderByCloudApi } from '@wabot-dev/framework'
import { NotificationTransport, type NotificationTextRequest } from '../application/NotificationTransport.ts'

@singleton()
export class WhatsAppNotificationTransport extends NotificationTransport {
  constructor(private sender: WhatsAppSenderByCloudApi) {
    super()
  }

  async sendText(request: NotificationTextRequest): Promise<void> {
    await this.sender.sendWhatsApp({
      from: request.from,
      to: request.to,
      message: {
        text: request.text,
      },
    })
  }
}
