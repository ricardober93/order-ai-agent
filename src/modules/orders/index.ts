// Orders Module - Public exports

// Domain
export { Order } from './domain/Order.js';
export {
  OrderStatus,
  OrderStateTransitions,
} from './domain/OrderTypes.js';
export type {
  IOrderData,
  IOrderItemData,
  ICart,
  ICartItem,
  IOrderSummary,
} from './domain/OrderTypes.js';

// Application
export { CartService } from './application/CartService.js';
export { OrderService } from './application/OrderService.js';
export type {
  AddToCartRequest,
  UpdateCartItemRequest,
} from './application/CartService.js';

// Infrastructure
export { OrderRepository } from './infrastructure/OrderRepository.js';
