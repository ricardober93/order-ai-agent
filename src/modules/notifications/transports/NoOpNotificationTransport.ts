import { singleton } from '@wabot-dev/framework'
import { NotificationTransport, type NotificationTextRequest } from './NotificationTransport.ts'

@singleton()
export class NoOpNotificationTransport extends NotificationTransport {
  async sendText(_request: NotificationTextRequest): Promise<void> {
    // Intentionally does nothing — used when no real notification channel is configured
  }
}
