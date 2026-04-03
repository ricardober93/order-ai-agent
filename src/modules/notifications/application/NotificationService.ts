import { singleton } from '@wabot-dev/framework'
import type { Order } from '../../orders/domain/Order.ts'
import {
  buildAdminNewOrderMessage,
  buildAdminPaymentReceivedMessage,
  buildCustomerOrderConfirmedMessage,
  buildCustomerPaymentExpiredMessage,
  buildCustomerPaymentLinkMessage,
  buildCustomerStatusUpdateMessage,
} from '../templates/index.ts'
import { NotificationTargets } from './NotificationTargets.ts'
import { NotificationTransport } from './NotificationTransport.ts'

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
    await this.transport.sendText({
      from: this.targets.businessPhoneNumber,
      to: order.customerPhone,
      text: buildCustomerOrderConfirmedMessage(order),
    })
  }
}
