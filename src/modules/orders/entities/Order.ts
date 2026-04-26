// Order Entity - Wabot Pattern
// Extends Entity<IOrderData> with state machine and business logic

import { Entity } from '@wabot-dev/framework'
import type { IOrderData, IOrderItemData, OrderStatus, ServiceMode } from '../types/OrderTypes.ts'
import { ORDER_STATUS, OrderStateTransitions, SERVICE_MODE } from '../types/OrderTypes.ts'
import type { Money } from '../../shared/types.ts'
import { OrderStateError, ValidationError } from '../../shared/errors.ts'
import {
  DEPOSIT_PERCENTAGE,
  PAYMENT_LINK_EXPIRATION_MINUTES,
} from '../../shared/constants.ts'

export class Order extends Entity<IOrderData> {
  // Getters for common fields
  get customerId(): string {
    return this.data.customerId
  }

  get customerPhone(): string {
    return this.data.customerPhone
  }

  get serviceMode(): ServiceMode {
    return this.data.serviceMode ?? SERVICE_MODE.DELIVERY
  }

  get status(): OrderStatus {
    return this.data.status
  }

  get items(): IOrderItemData[] {
    return this.data.items || []
  }

  get total(): Money {
    return this.data.total
  }

  get deliveryAddress(): string {
    return this.data.deliveryAddress
  }

  get deliveryFee(): Money {
    return this.data.deliveryFee
  }

  get paymentId(): string | undefined {
    return this.data.paymentId
  }

  get paymentStatus(): string | undefined {
    return this.data.paymentStatus
  }

  get notes(): string | undefined {
    return this.data.notes
  }

  get expiresAt(): Date | undefined {
    return this.data.expiresAt ? new Date(this.data.expiresAt) : undefined
  }

  get deliveredAt(): Date | undefined {
    return this.data.deliveredAt ? new Date(this.data.deliveredAt) : undefined
  }

  get depositAmount(): Money | undefined {
    return this.data.depositAmount
  }

  get depositPaid(): boolean {
    return this.data.depositPaid ?? false
  }

  get remainingAmount(): Money | undefined {
    return this.data.remainingAmount
  }

  // State Machine Methods

  canTransitionTo(newStatus: OrderStatus): boolean {
    const allowedTransitions = OrderStateTransitions[this.data.status]
    return allowedTransitions.includes(newStatus)
  }

  transitionTo(newStatus: OrderStatus, reason?: string): void {
    if (!this.canTransitionTo(newStatus)) {
      throw new OrderStateError(this.data.status, newStatus, reason)
    }

    this.data.status = newStatus

    // Set timestamps based on status
    if (newStatus === ORDER_STATUS.DELIVERED) {
      this.data.deliveredAt = new Date().toISOString()
    }
  }

  // Cart operations (before order is confirmed)

  addItem(item: IOrderItemData): void {
    if (this.data.status !== ORDER_STATUS.CART) {
      throw new ValidationError('Cannot modify items after order is confirmed')
    }

    this.data.items = [...this.items, item]
    this.recalculateTotal()
  }

  removeItem(itemId: string): void {
    if (this.data.status !== ORDER_STATUS.CART) {
      throw new ValidationError('Cannot modify items after order is confirmed')
    }

    this.data.items = this.items.filter((item) => item.id !== itemId)
    this.recalculateTotal()
  }

  updateItemQuantity(itemId: string, quantity: number): void {
    if (this.data.status !== ORDER_STATUS.CART) {
      throw new ValidationError('Cannot modify items after order is confirmed')
    }

    if (quantity < 1) {
      this.removeItem(itemId)
      return
    }

    const item = this.items.find((item) => item.id === itemId)
    if (item) {
      item.quantity = quantity
      item.subtotal = item.unitPrice * quantity
      this.recalculateTotal()
    }
  }

  clearItems(): void {
    if (this.data.status !== ORDER_STATUS.CART) {
      throw new ValidationError('Cannot clear items after order is confirmed')
    }

    this.data.items = []
    this.recalculateTotal()
  }

  // Order confirmation

  confirmOrder(
    deliveryAddress: string,
    deliveryFee: Money,
    serviceMode: ServiceMode = SERVICE_MODE.DELIVERY,
  ): void {
    if (this.data.status !== ORDER_STATUS.CART) {
      throw new ValidationError('Order already confirmed')
    }

    if (this.items.length === 0) {
      throw new ValidationError('Cannot confirm order with no items')
    }

    if (serviceMode === SERVICE_MODE.DELIVERY && !deliveryAddress.trim()) {
      throw new ValidationError('Delivery address is required')
    }

    this.data.serviceMode = serviceMode
    this.data.deliveryAddress = deliveryAddress.trim()
    this.data.deliveryFee = serviceMode === SERVICE_MODE.PICKUP ? 0 : deliveryFee
    this.data.total = this.calculateItemsTotal() + this.data.deliveryFee

    const halfTotal = this.data.total * DEPOSIT_PERCENTAGE
    this.data.depositAmount = halfTotal
    this.data.depositPaid = false
    this.data.remainingAmount = halfTotal
    this.data.status = ORDER_STATUS.AWAITING_DEPOSIT

    const expiresAt = new Date()
    expiresAt.setMinutes(expiresAt.getMinutes() + PAYMENT_LINK_EXPIRATION_MINUTES)
    this.data.expiresAt = expiresAt.toISOString()
  }

  // Payment operations

  attachPayment(paymentId: string): void {
    const canAttach =
      this.data.status === ORDER_STATUS.PENDING_PAYMENT ||
      this.data.status === ORDER_STATUS.AWAITING_DEPOSIT

    if (!canAttach) {
      throw new ValidationError('Cannot attach payment to order not awaiting payment')
    }

    this.data.paymentId = paymentId
    this.data.paymentStatus = 'pending'
  }

  markAsPaid(): void {
    if (this.data.status === ORDER_STATUS.PAID && this.data.paymentStatus === 'completed') {
      return
    }

    this.transitionTo(ORDER_STATUS.PAID, 'Payment completed')
    this.data.paymentStatus = 'completed'
  }

  markPaymentAsFailed(reason: string): void {
    this.data.paymentStatus = 'failed'
  }

  markAsExpired(): void {
    if (this.data.status === ORDER_STATUS.AWAITING_DEPOSIT) {
      this.transitionTo(ORDER_STATUS.EXPIRED, 'Deposit link expired')
    } else {
      this.transitionTo(ORDER_STATUS.EXPIRED, 'Payment link expired')
    }
    this.data.paymentStatus = 'expired'
  }

  // Deposit operations

  markDepositAsPaid(): void {
    if (this.data.status !== ORDER_STATUS.AWAITING_DEPOSIT) {
      throw new ValidationError('Order is not awaiting deposit')
    }

    this.transitionTo(ORDER_STATUS.PENDING_PAYMENT, 'Deposit paid')
    this.data.depositPaid = true
  }

  validateDepositAmount(amount: Money): 'valid' | 'less' | 'over' {
    const expectedDeposit = this.data.depositAmount ?? 0

    if (amount < expectedDeposit) {
      return 'less'
    }

    if (amount > expectedDeposit) {
      return 'over'
    }

    return 'valid'
  }

  applyOverpayment(amount: Money): void {
    if (this.data.remainingAmount === undefined) {
      return
    }

    const overpayment = amount - (this.data.depositAmount ?? 0)
    this.data.remainingAmount = Math.max(0, this.data.remainingAmount - overpayment)
  }

  canModifySize(): boolean {
    return !this.data.depositPaid
  }

  // Retry expired payment

  retryPayment(): void {
    if (this.data.status === ORDER_STATUS.EXPIRED) {
      if (this.data.depositPaid === false) {
        this.data.status = ORDER_STATUS.AWAITING_DEPOSIT
      } else {
        this.data.status = ORDER_STATUS.PENDING_PAYMENT
      }
      this.data.paymentStatus = 'pending'

      const expiresAt = new Date()
      expiresAt.setMinutes(expiresAt.getMinutes() + PAYMENT_LINK_EXPIRATION_MINUTES)
      this.data.expiresAt = expiresAt.toISOString()
    } else {
      throw new ValidationError('Only expired orders can be retried')
    }
  }

  // Fulfillment operations

  startPreparation(): void {
    this.transitionTo(ORDER_STATUS.PREPARING, 'Order preparation started')
  }

  markAsReady(): void {
    this.transitionTo(ORDER_STATUS.READY, 'Order ready for delivery')
  }

  markAsInTransit(): void {
    if (this.serviceMode === SERVICE_MODE.PICKUP) {
      throw new ValidationError('Pickup orders do not use in_transit status')
    }
    this.transitionTo(ORDER_STATUS.IN_TRANSIT, 'Order out for delivery')
  }

  markAsDelivered(): void {
    this.transitionTo(ORDER_STATUS.DELIVERED, 'Order delivered to customer')
  }

  cancel(reason: string): void {
    if (
      this.data.status === ORDER_STATUS.DELIVERED ||
      this.data.status === ORDER_STATUS.CANCELLED
    ) {
      throw new ValidationError(`Cannot cancel order in ${this.data.status} status`)
    }
    this.transitionTo(ORDER_STATUS.CANCELLED, reason)
  }

  // Calculation helpers

  private recalculateTotal(): void {
    const itemsTotal = this.calculateItemsTotal()
    this.data.total = itemsTotal + (this.data.deliveryFee || 0)
  }

  private calculateItemsTotal(): Money {
    return this.items.reduce((sum, item) => sum + item.subtotal, 0)
  }

  getItemsTotal(): Money {
    return this.calculateItemsTotal()
  }

  getItemCount(): number {
    return this.items.reduce((sum, item) => sum + item.quantity, 0)
  }

  // Business logic checks

  isPaymentExpired(): boolean {
    if (!this.data.expiresAt) return false
    return new Date() > new Date(this.data.expiresAt)
  }

  canBeCancelled(): boolean {
    return (
      this.data.status !== ORDER_STATUS.DELIVERED && this.data.status !== ORDER_STATUS.CANCELLED
    )
  }

  canModifyItems(): boolean {
    return this.data.status === ORDER_STATUS.CART
  }

  // Summary for notifications

  getSummary() {
    return {
      orderId: this.id,
      status: this.data.status,
      serviceMode: this.serviceMode,
      customerPhone: this.data.customerPhone,
      itemCount: this.getItemCount(),
      total: this.data.total,
      deliveryAddress: this.data.deliveryAddress,
    }
  }
}
