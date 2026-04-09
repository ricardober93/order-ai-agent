import { cron } from '@wabot-dev/framework'
import { PaymentService, isManualPaymentEnabled } from '../application/PaymentService.ts'

const REMINDER_INTERVAL_MINUTES = parseInt(process.env.ADMIN_PAYMENT_REMINDER_MINUTES || '30', 10)
const CRON_EXPRESSION = `*/${REMINDER_INTERVAL_MINUTES} * * * *`

@cron({ name: 'payment-validation-reminder', cron: CRON_EXPRESSION })
export class PaymentReminderCron {
  constructor(private paymentService: PaymentService) {}

  async handle() {
    if (!isManualPaymentEnabled()) {
      return
    }

    await this.paymentService.checkAndNotifyPendingValidations()
  }
}
