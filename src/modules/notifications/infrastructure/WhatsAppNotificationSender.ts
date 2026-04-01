export class WhatsAppNotificationSender {
  async sendText(to: string, message: string): Promise<void> {
    console.log(`[WhatsApp->${to}] ${message}`)
  }
}
