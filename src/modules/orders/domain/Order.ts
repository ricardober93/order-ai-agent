// Order Entity - Wabot Pattern
// Extends Entity<IOrderData> with state machine and business logic

import { Entity } from '@wabot-dev/framework';
import type { IOrderData, IOrderItemData, OrderStatus } from './OrderTypes.ts';
import { OrderStateTransitions } from './OrderTypes.ts';
import type { Money } from '../../shared/types.js';
import { OrderStateError, ValidationError } from '../../shared/errors.ts';

export class Order extends Entity<IOrderData> {
  // Getters for common fields
  get customerId(): string {
    return this.data.customerId;
  }

  get customerPhone(): string {
    return this.data.customerPhone;
  }

  get status(): OrderStatus {
    return this.data.status;
  }

  get items(): IOrderItemData[] {
    return this.data.items || [];
  }

  get total(): Money {
    return this.data.total;
  }

  get deliveryAddress(): string {
    return this.data.deliveryAddress;
  }

  get deliveryFee(): Money {
    return this.data.deliveryFee;
  }

  get paymentId(): string | undefined {
    return this.data.paymentId;
  }

  get paymentStatus(): string | undefined {
    return this.data.paymentStatus;
  }

  get notes(): string | undefined {
    return this.data.notes;
  }

  get expiresAt(): Date | undefined {
    return this.data.expiresAt ? new Date(this.data.expiresAt) : undefined;
  }

  get deliveredAt(): Date | undefined {
    return this.data.deliveredAt ? new Date(this.data.deliveredAt) : undefined;
  }

  // State Machine Methods

  canTransitionTo(newStatus: OrderStatus): boolean {
    const allowedTransitions = OrderStateTransitions[this.data.status];
    return allowedTransitions.includes(newStatus);
  }

  transitionTo(newStatus: OrderStatus, reason?: string): void {
    if (!this.canTransitionTo(newStatus)) {
      throw new OrderStateError(this.data.status, newStatus, reason);
    }

    this.data.status = newStatus;

    // Set timestamps based on status
    if (newStatus === 'delivered') {
      this.data.deliveredAt = new Date().toISOString();
    }
  }

  // Cart operations (before order is confirmed)

  addItem(item: IOrderItemData): void {
    if (this.data.status !== 'cart') {
      throw new ValidationError('Cannot modify items after order is confirmed');
    }

    this.data.items = [...this.items, item];
    this.recalculateTotal();
  }

  removeItem(itemId: string): void {
    if (this.data.status !== 'cart') {
      throw new ValidationError('Cannot modify items after order is confirmed');
    }

    this.data.items = this.items.filter(item => (item as Record<string, unknown>).id !== itemId);
    this.recalculateTotal();
  }

  updateItemQuantity(itemId: string, quantity: number): void {
    if (this.data.status !== 'cart') {
      throw new ValidationError('Cannot modify items after order is confirmed');
    }

    if (quantity < 1) {
      this.removeItem(itemId);
      return;
    }

    const item = this.items.find(item => (item as Record<string, unknown>).id === itemId);
    if (item) {
      item.quantity = quantity;
      item.subtotal = item.unitPrice * quantity;
      this.recalculateTotal();
    }
  }

  clearItems(): void {
    if (this.data.status !== 'cart') {
      throw new ValidationError('Cannot clear items after order is confirmed');
    }

    this.data.items = [];
    this.recalculateTotal();
  }

  // Order confirmation

  confirmOrder(deliveryAddress: string, deliveryFee: Money): void {
    if (this.data.status !== 'cart') {
      throw new ValidationError('Order already confirmed');
    }

    if (this.items.length === 0) {
      throw new ValidationError('Cannot confirm order with no items');
    }

    if (!deliveryAddress.trim()) {
      throw new ValidationError('Delivery address is required');
    }

    this.data.deliveryAddress = deliveryAddress;
    this.data.deliveryFee = deliveryFee;
    this.data.total = this.calculateItemsTotal() + deliveryFee;
    this.data.status = 'pending_payment';

    // Set expiration (30 minutes)
    const expiresAt = new Date();
    expiresAt.setMinutes(expiresAt.getMinutes() + 30);
    this.data.expiresAt = expiresAt.toISOString();
  }

  // Payment operations

  attachPayment(paymentId: string): void {
    if (this.data.status !== 'pending_payment') {
      throw new ValidationError('Cannot attach payment to order not awaiting payment');
    }

    this.data.paymentId = paymentId;
    this.data.paymentStatus = 'pending';
  }

  markAsPaid(): void {
    this.transitionTo('paid', 'Payment completed');
    this.data.paymentStatus = 'completed';
  }

  markPaymentAsFailed(reason: string): void {
    this.data.paymentStatus = 'failed';
    // Don't change order status, allow retry
  }

  markAsExpired(): void {
    this.transitionTo('expired', 'Payment link expired');
    this.data.paymentStatus = 'expired';
  }

  // Fulfillment operations

  startPreparation(): void {
    this.transitionTo('preparing', 'Order preparation started');
  }

  markAsReady(): void {
    this.transitionTo('ready', 'Order ready for delivery');
  }

  markAsInTransit(): void {
    this.transitionTo('in_transit', 'Order out for delivery');
  }

  markAsDelivered(): void {
    this.transitionTo('delivered', 'Order delivered to customer');
  }

  cancel(reason: string): void {
    if (['delivered', 'cancelled'].includes(this.data.status)) {
      throw new ValidationError(`Cannot cancel order in ${this.data.status} status`);
    }
    this.transitionTo('cancelled', reason);
  }

  // Retry expired payment
  retryPayment(): void {
    if (this.data.status !== 'expired') {
      throw new ValidationError('Only expired orders can be retried');
    }

    this.data.status = 'pending_payment';
    this.data.paymentStatus = 'pending';

    // Reset expiration
    const expiresAt = new Date();
    expiresAt.setMinutes(expiresAt.getMinutes() + 30);
    this.data.expiresAt = expiresAt.toISOString();
  }

  // Calculation helpers

  private recalculateTotal(): void {
    const itemsTotal = this.calculateItemsTotal();
    this.data.total = itemsTotal + (this.data.deliveryFee || 0);
  }

  private calculateItemsTotal(): Money {
    return this.items.reduce((sum, item) => sum + item.subtotal, 0);
  }

  getItemsTotal(): Money {
    return this.calculateItemsTotal();
  }

  getItemCount(): number {
    return this.items.reduce((sum, item) => sum + item.quantity, 0);
  }

  // Business logic checks

  isPaymentExpired(): boolean {
    if (!this.data.expiresAt) return false;
    return new Date() > new Date(this.data.expiresAt);
  }

  canBeCancelled(): boolean {
    return !['delivered', 'cancelled'].includes(this.data.status);
  }

  canModifyItems(): boolean {
    return this.data.status === 'cart';
  }

  // Summary for notifications

  getSummary() {
    return {
      orderId: this.id,
      status: this.data.status,
      customerPhone: this.data.customerPhone,
      itemCount: this.getItemCount(),
      total: this.data.total,
      deliveryAddress: this.data.deliveryAddress,
    };
  }
}
