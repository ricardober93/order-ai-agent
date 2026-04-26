import { singleton } from '@wabot-dev/framework'
import type { Order } from '../../orders/entities/Order.ts'
import type { Money } from '../../shared/types.ts'
import {
  buildAdminNewOrderMessage,
  buildAdminPaymentReceivedMessage,
  buildAdminScreenshotReceivedMessage,
  buildAdminPaymentReminderMessage,
  buildAdminPaymentApprovedMessage,
  buildCustomerOrderConfirmedMessage,
  buildCustomerPaymentExpiredMessage,
  buildCustomerPaymentLinkMessage,
  buildCustomerStatusUpdateMessage,
  buildCustomerManualPaymentRequestMessage,
  buildCustomerPaymentValidatedMessage,
  buildCustomerPaymentRejectedMessage,
  buildCustomerPaymentExpiredManualMessage,
} from '../templates/index.ts'
import { NotificationTargets } from '../config/NotificationTargets.ts'
import { NotificationTransport } from '../transports/NotificationTransport.ts'

interface PaymentCustomerData {
  amount: Money
  paymentDate?: string
  reference?: string
  customerPhone: string
  paymentDescription?: string
}

@singleton()
export class NotificationService {
  constructor(
    private transport: NotificationTransport,
    private targets: NotificationTargets,
  ) {}

  async notifyNewOrder(order: Order): Promise<void> {
    await this.transport.sendText({
      from: this.targets.businessPhoneNumber,
      to: this.targets.adminPhoneNumber,
      text: buildAdminNewOrderMessage(order),
    })
  }

  async notifyNewPaidOrder(order: Order): Promise<void> {
    await this.transport.sendText({
      from: this.targets.businessPhoneNumber,
      to: this.targets.adminPhoneNumber,
      text: buildAdminPaymentReceivedMessage(order),
    })
  }

  async notifyOrderStatusChange(order: Order): Promise<void> {
    await this.transport.sendText({
      from: this.targets.businessPhoneNumber,
      to: order.customerPhone,
      text: buildCustomerStatusUpdateMessage(order),
    })
  }

  async notifyPaymentExpired(order: Order, checkoutUrl?: string): Promise<void> {
    await this.transport.sendText({
      from: this.targets.businessPhoneNumber,
      to: order.customerPhone,
      text: buildCustomerPaymentExpiredMessage(order, checkoutUrl),
    })
  }

  async notifyPaymentLinkSent(order: Order, checkoutUrl: string): Promise<void> {
    await this.transport.sendText({
      from: this.targets.businessPhoneNumber,
      to: order.customerPhone,
      text: buildCustomerPaymentLinkMessage(order, checkoutUrl),
    })
  }

  async notifyOrderConfirmed(order: Order): Promise<void> {
    const paymentInfo =
      process.env.PAYMENT_BANK_NAME && process.env.PAYMENT_ACCOUNT_NUMBER
        ? {
            bankName: process.env.PAYMENT_BANK_NAME,
            accountNumber: process.env.PAYMENT_ACCOUNT_NUMBER,
            accountType: process.env.PAYMENT_ACCOUNT_TYPE || 'móvil',
            accountHolder: process.env.PAYMENT_ACCOUNT_HOLDER || '',
          }
        : undefined

    await this.transport.sendText({
      from: this.targets.businessPhoneNumber,
      to: order.customerPhone,
      text: buildCustomerOrderConfirmedMessage(order, this.targets.businessPhoneNumber, paymentInfo),
    })
  }

  async notifyPaymentScreenshotReceived(
    order: Order,
    screenshotUrl: string,
    customerData: PaymentCustomerData,
  ): Promise<void> {
    await this.transport.sendText({
      from: this.targets.businessPhoneNumber,
      to: this.targets.adminPhoneNumber,
      text: buildAdminScreenshotReceivedMessage(order, screenshotUrl, customerData),
    })
  }

  async notifyPaymentValidated(order: Order): Promise<void> {
    await this.transport.sendText({
      from: this.targets.businessPhoneNumber,
      to: order.customerPhone,
      text: buildCustomerPaymentValidatedMessage(order),
    })
  }

  async notifyPaymentRejected(order: Order, reason: string): Promise<void> {
    await this.transport.sendText({
      from: this.targets.businessPhoneNumber,
      to: order.customerPhone,
      text: buildCustomerPaymentRejectedMessage(order, reason),
    })
  }

  async notifyAdminPaymentReminder(
    payments: { id: string; amount: Money; customerPhone: string }[],
  ): Promise<void> {
    await this.transport.sendText({
      from: this.targets.businessPhoneNumber,
      to: this.targets.adminPhoneNumber,
      text: buildAdminPaymentReminderMessage(payments),
    })
  }

  async notifyAdminPaymentApproved(order: Order): Promise<void> {
    await this.transport.sendText({
      from: this.targets.businessPhoneNumber,
      to: this.targets.adminPhoneNumber,
      text: buildAdminPaymentApprovedMessage(order),
    })
  }

  async notifyManualPaymentRequest(order: Order): Promise<void> {
    await this.transport.sendText({
      from: this.targets.businessPhoneNumber,
      to: order.customerPhone,
      text: buildCustomerManualPaymentRequestMessage(order),
    })
  }

  async notifyPaymentExpiredManual(order: Order): Promise<void> {
    await this.transport.sendText({
      from: this.targets.businessPhoneNumber,
      to: order.customerPhone,
      text: buildCustomerPaymentExpiredManualMessage(order),
    })
  }
}
