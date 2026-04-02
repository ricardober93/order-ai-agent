// Orders Module - Public exports

// Domain
export { Order } from './domain/Order.ts'
export { ORDER_STATUS, SERVICE_MODE, OrderStateTransitions } from './domain/OrderTypes.ts'
export type {
  OrderStatus,
  ServiceMode,
  IOrderData,
  IOrderItemData,
  ICart,
  ICartItem,
  IOrderSummary,
} from './domain/OrderTypes.ts'

// Application
export { CartService } from './application/CartService.ts'
export { OrderService } from './application/OrderService.ts'
export type { AddToCartRequest, UpdateCartItemRequest } from './application/CartService.ts'

// Infrastructure
export { OrderRepository } from './infrastructure/OrderRepository.ts'
