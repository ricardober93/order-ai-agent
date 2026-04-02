// Notification Service - Application Layer
// Handles notifications to customers and admin

import { singleton } from '@wabot-dev/framework'
import type { Order } from '../../orders/domain/Order.ts'
import {
  buildAdminNewOrderMessage,
  buildAdminPaymentReceivedMessage,
} from '../templates/OrderTemplates.ts'
import {
  buildCustomerOrderConfirmedMessage,
  buildCustomerPaymentExpiredMessage,
  buildCustomerPaymentLinkMessage,
  buildCustomerStatusUpdateMessage,
} from '../templates/CustomerTemplates.ts'
import { WhatsAppNotificationSender } from '../infrastructure/WhatsAppNotificationSender.ts'

@singleton()
export class NotificationService {
  private readonly sender = new WhatsAppNotificationSender()
  private readonly adminPhone = process.env.ADMIN_PHONE_NUMBER ?? process.env.ADMIN_PHONE ?? 'admin'

  constructor() {}

  async notifyNewOrder(order: Order): Promise<void> {
    await this.sender.sendText(this.adminPhone, buildAdminNewOrderMessage(order))
  }

  async notifyNewPaidOrder(order: Order): Promise<void> {
    await this.sender.sendText(this.adminPhone, buildAdminPaymentReceivedMessage(order))
  }

  async notifyOrderStatusChange(order: Order): Promise<void> {
    await this.sender.sendText(order.customerPhone, buildCustomerStatusUpdateMessage(order))
  }

  async notifyPaymentExpired(order: Order, checkoutUrl?: string): Promise<void> {
    await this.sender.sendText(
      order.customerPhone,
      buildCustomerPaymentExpiredMessage(order, checkoutUrl),
    )
  }

  async notifyPaymentLinkSent(order: Order, checkoutUrl: string): Promise<void> {
    await this.sender.sendText(
      order.customerPhone,
      buildCustomerPaymentLinkMessage(order, checkoutUrl),
    )
  }

  async notifyOrderConfirmed(order: Order): Promise<void> {
    await this.sender.sendText(order.customerPhone, buildCustomerOrderConfirmedMessage(order))
  }
}
