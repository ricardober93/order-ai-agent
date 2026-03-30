// Notification Service - Application Layer
// Handles notifications to customers and admin

import { singleton } from '@wabot-dev/framework';
import type { Order } from '../../orders/domain/Order.js';

@singleton()
export class NotificationService {
  constructor() {}

  async notifyNewOrder(order: Order): Promise<void> {
    // TODO: Implement notification to admin
    console.log(`[Notification] New order ${order.id} from ${order.customerPhone}`);
  }

  async notifyNewPaidOrder(order: Order): Promise<void> {
    // TODO: Implement notification to admin
    console.log(`[Notification] Order ${order.id} paid - $${order.total}`);
  }

  async notifyOrderStatusChange(order: Order): Promise<void> {
    // TODO: Implement notification to customer
    console.log(`[Notification] Order ${order.id} status: ${order.status}`);
  }

  async notifyPaymentExpired(order: Order): Promise<void> {
    // TODO: Implement notification to customer
    console.log(`[Notification] Order ${order.id} payment expired`);
  }

  async notifyPaymentLinkSent(order: Order, checkoutUrl: string): Promise<void> {
    // TODO: Implement notification to customer
    console.log(`[Notification] Payment link sent for order ${order.id}`);
  }
}
