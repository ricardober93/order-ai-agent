// Orders domain interfaces for WhatsApp Order Bot
// Following Wabot pattern: IEntityData -> Entity -> PgCrudRepository

import type { IEntityData } from '@wabot-dev/framework'
import type { Money } from '../../shared/types.ts'
import type { IProductSnapshot } from '../../catalog/domain/CatalogTypes.ts'

export const ORDER_STATUS = {
  CART: 'cart',
  AWAITING_DEPOSIT: 'awaiting_deposit',
  PENDING_PAYMENT: 'pending_payment',
  PAID: 'paid',
  PREPARING: 'preparing',
  READY: 'ready',
  IN_TRANSIT: 'in_transit',
  DELIVERED: 'delivered',
  CANCELLED: 'cancelled',
  EXPIRED: 'expired',
} as const

export type OrderStatus = (typeof ORDER_STATUS)[keyof typeof ORDER_STATUS]

export const SERVICE_MODE = {
  DELIVERY: 'delivery',
  PICKUP: 'pickup',
} as const

export type ServiceMode = (typeof SERVICE_MODE)[keyof typeof SERVICE_MODE]

export interface IOrderItemData {
  id?: string
  orderId: string
  productSnapshot: IProductSnapshot
  quantity: number
  selectedModifiers: Array<{
    groupName: string
    modifierId: string
    modifierName: string
    priceAdjustment: Money
  }>
  notes?: string
  unitPrice: Money
  subtotal: Money
}

export interface IOrderData extends IEntityData {
  _type?: 'order'
  customerId: string
  customerPhone: string
  serviceMode?: ServiceMode
  status: OrderStatus
  items: IOrderItemData[]
  total: Money
  deliveryAddress: string
  deliveryFee: Money
  depositAmount?: Money
  depositPaid?: boolean
  remainingAmount?: Money
  paymentId?: string
  paymentStatus?: 'pending' | 'completed' | 'failed' | 'expired'
  notes?: string
  expiresAt?: string
  deliveredAt?: string
}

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
  serviceMode?: ServiceMode
  items: ICartItem[]
  total: Money
  deliveryFee: Money
  createdAt: Date
  updatedAt: Date
}

export const OrderStateTransitions: Record<OrderStatus, OrderStatus[]> = {
  [ORDER_STATUS.CART]: [ORDER_STATUS.AWAITING_DEPOSIT, ORDER_STATUS.CANCELLED],
  [ORDER_STATUS.AWAITING_DEPOSIT]: [
    ORDER_STATUS.PENDING_PAYMENT,
    ORDER_STATUS.EXPIRED,
    ORDER_STATUS.CANCELLED,
  ],
  [ORDER_STATUS.PENDING_PAYMENT]: [ORDER_STATUS.PAID, ORDER_STATUS.EXPIRED, ORDER_STATUS.CANCELLED],
  [ORDER_STATUS.PAID]: [ORDER_STATUS.PREPARING, ORDER_STATUS.CANCELLED],
  [ORDER_STATUS.PREPARING]: [ORDER_STATUS.READY, ORDER_STATUS.CANCELLED],
  [ORDER_STATUS.READY]: [ORDER_STATUS.IN_TRANSIT, ORDER_STATUS.DELIVERED, ORDER_STATUS.CANCELLED],
  [ORDER_STATUS.IN_TRANSIT]: [ORDER_STATUS.DELIVERED],
  [ORDER_STATUS.DELIVERED]: [],
  [ORDER_STATUS.CANCELLED]: [],
  [ORDER_STATUS.EXPIRED]: [ORDER_STATUS.CART, ORDER_STATUS.AWAITING_DEPOSIT],
}

export interface IOrderSummary {
  orderId: string
  status: OrderStatus
  serviceMode?: ServiceMode
  customerName?: string
  customerPhone: string
  itemCount: number
  total: Money
  deliveryAddress: string
  estimatedDeliveryTime?: number
}
