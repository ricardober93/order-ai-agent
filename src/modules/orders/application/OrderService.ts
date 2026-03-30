// Order Service - Application Layer
// Business logic and use cases for orders

import { singleton } from '@wabot-dev/framework';
import { OrderRepository } from '../infrastructure/OrderRepository.ts';
import { Order } from '../domain/Order.ts';
import { NotificationService } from '../../notifications/application/NotificationService.ts';
import type { OrderStatus } from '../domain/OrderTypes.js';
import { NotFoundError, ValidationError, UnauthorizedError } from '../../shared/errors.ts';
import { Money } from '../../shared/types.js';

interface UpdateOrderStatusRequest {
  orderId: string;
  newStatus: OrderStatus;
  reason?: string;
}

@singleton()
export class OrderService {
  constructor(
    private orderRepo: OrderRepository,
    private notificationService: NotificationService
  ) {}

  async getOrder(orderId: string): Promise<Order> {
    const order = await this.orderRepo.findById(orderId);
    if (!order) {
      throw new NotFoundError('Order', orderId);
    }
    return order;
  }

  async listOrders(options?: {
    status?: OrderStatus;
    customerId?: string;
    today?: boolean;
  }): Promise<Order[]> {
    if (options?.today) {
      return this.orderRepo.findToday();
    }
    if (options?.status) {
      return this.orderRepo.findByStatus(options.status);
    }
    if (options?.customerId) {
      return this.orderRepo.findByCustomer(options.customerId);
    }
    return this.orderRepo.findAll();
  }

  async updateOrderStatus(request: UpdateOrderStatusRequest): Promise<Order> {
    const { orderId, newStatus, reason } = request;

    const order = await this.getOrder(orderId);

    // Perform the transition
    switch (newStatus) {
      case 'preparing':
        order.startPreparation();
        break;
      case 'ready':
        order.markAsReady();
        break;
      case 'in_transit':
        order.markAsInTransit();
        break;
      case 'delivered':
        order.markAsDelivered();
        break;
      case 'cancelled':
        order.cancel(reason || 'Cancelled by admin');
        break;
      default:
        throw new ValidationError(`Cannot manually transition to ${newStatus}`);
    }

    await this.orderRepo.update(order);

    // Notify customer of status change
    await this.notificationService.notifyOrderStatusChange(order);

    return order;
  }

  async cancelOrder(orderId: string, reason: string): Promise<Order> {
    const order = await this.getOrder(orderId);
    order.cancel(reason);
    await this.orderRepo.update(order);
    return order;
  }

  // Called by payment webhook
  async markOrderAsPaid(paymentId: string): Promise<Order> {
    const order = await this.orderRepo.findByPaymentId(paymentId);
    if (!order) {
      throw new NotFoundError('Order by payment', paymentId);
    }

    order.markAsPaid();
    await this.orderRepo.update(order);

    // Notify admin of payment
    await this.notificationService.notifyNewPaidOrder(order);

    return order;
  }

  // Cron job: Check expired payments
  async processExpiredPayments(): Promise<number> {
    const expiredOrders = await this.orderRepo.findExpiredBefore(new Date());

    for (const order of expiredOrders) {
      if (order.status === 'pending_payment') {
        order.markAsExpired();
        await this.orderRepo.update(order);

        // Notify customer
        await this.notificationService.notifyPaymentExpired(order);
      }
    }

    return expiredOrders.length;
  }

  // Get order statistics
  async getStatistics(startDate: Date, endDate: Date): Promise<{
    total: number;
    byStatus: Record<string, number>;
    totalRevenue: number;
  }> {
    return this.orderRepo.getStatistics(startDate, endDate);
  }

  // Search orders
  async searchOrders(query: string): Promise<Order[]> {
    return this.orderRepo.searchByPhone(query);
  }

  // Get active orders (for admin dashboard)
  async getActiveOrders(): Promise<Order[]> {
    return this.orderRepo.findActive();
  }

  // Retry expired payment
  async retryPayment(orderId: string): Promise<Order> {
    const order = await this.getOrder(orderId);
    order.retryPayment();
    await this.orderRepo.update(order);
    return order;
  }

  // Validate order belongs to customer
  async validateOrderOwnership(orderId: string, customerId: string): Promise<void> {
    const order = await this.getOrder(orderId);
    if (order.customerId !== customerId) {
      throw new UnauthorizedError('Order does not belong to customer');
    }
  }
}
