// Orders domain interfaces for WhatsApp Order Bot
// Following Wabot pattern: IStorableData -> Entity -> PgCrudRepository

import { type IStorableData } from '@wabot-dev/framework'
import type { Money } from '../../shared/types.js'
import type { IProductSnapshot, IModifierData } from '../../catalog/domain/CatalogTypes.js'

// ============== Order Status ==============

export enum OrderStatus {
  CART = 'cart', // En construcción (no persistido aún)
  PENDING_PAYMENT = 'pending_payment', // Esperando pago
  PAID = 'paid', // Pago confirmado
  PREPARING = 'preparing', // En preparación
  READY = 'ready', // Listo para entrega
  IN_TRANSIT = 'in_transit', // En camino
  DELIVERED = 'delivered', // Entregado
  CANCELLED = 'cancelled', // Cancelado
  EXPIRED = 'expired', // Pago expirado
}

// ============== Order Item ==============

export interface IOrderItemData extends IStorableData {
  orderId: string // Reference to parent order
  productSnapshot: IProductSnapshot // Snapshot at time of order
  quantity: number
  selectedModifiers: Array<{
    groupName: string
    modifierId: string
    modifierName: string
    priceAdjustment: Money
  }>
  notes?: string
  unitPrice: Money // Calculated with modifiers
  subtotal: Money // unitPrice * quantity
}

// ============== Order ==============

export interface IOrderData extends IStorableData {
  customerId: string
  customerPhone: string
  status: OrderStatus
  items: IOrderItemData[] // Embedded items
  total: Money
  deliveryAddress: string
  deliveryFee: Money
  paymentId?: string // Reference to payment
  paymentStatus?: 'pending' | 'completed' | 'failed' | 'expired'
  notes?: string
  expiresAt?: string // ISO date for payment expiration
  deliveredAt?: string // ISO date when delivered
}

// ============== Cart (Transient) ==============

export interface ICartItem {
  productId: string
  productName: string
  productSnapshot: IProductSnapshot
  quantity: number
  selectedModifiers: Array<{
    groupId: string
    modifierId: string
    modifierName: string
    priceAdjustment: Money
  }>
  notes?: string
  unitPrice: Money
  subtotal: Money
}

export interface ICart {
  customerId: string
  customerPhone: string
  items: ICartItem[]
  total: Money
  deliveryFee: Money
  createdAt: Date
  updatedAt: Date
}

// ============== State Machine Transitions ==============

export const OrderStateTransitions: Record<OrderStatus, OrderStatus[]> = {
  [OrderStatus.CART]: [OrderStatus.PENDING_PAYMENT, OrderStatus.CANCELLED],
  [OrderStatus.PENDING_PAYMENT]: [OrderStatus.PAID, OrderStatus.EXPIRED, OrderStatus.CANCELLED],
  [OrderStatus.PAID]: [OrderStatus.PREPARING, OrderStatus.CANCELLED],
  [OrderStatus.PREPARING]: [OrderStatus.READY, OrderStatus.CANCELLED],
  [OrderStatus.READY]: [OrderStatus.IN_TRANSIT, OrderStatus.CANCELLED],
  [OrderStatus.IN_TRANSIT]: [OrderStatus.DELIVERED],
  [OrderStatus.DELIVERED]: [], // Terminal state
  [OrderStatus.CANCELLED]: [], // Terminal state
  [OrderStatus.EXPIRED]: [OrderStatus.CART, OrderStatus.PENDING_PAYMENT], // Can retry payment
}

// ============== Order Summary (for notifications) ==============

export interface IOrderSummary {
  orderId: string
  status: OrderStatus
  customerName?: string
  customerPhone: string
  itemCount: number
  total: Money
  deliveryAddress: string
  estimatedDeliveryTime?: number // minutes
}
