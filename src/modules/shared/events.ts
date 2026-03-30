// Domain events for WhatsApp Order Bot

import type { UUID, PhoneNumber, Money } from './types.js';

/**
 * Base domain event
 */
export interface DomainEvent {
  type: string;
  payload: Record<string, unknown>;
  timestamp: Date;
  metadata?: Record<string, unknown>;
}

/**
 * Event bus interface
 */
export interface EventBus {
  publish(event: DomainEvent): Promise<void>;
  subscribe<T extends DomainEvent>(
    eventType: T['type'],
    handler: (event: T) => Promise<void>
  ): void;
}

// ============== Order Events ==============

export interface OrderCreatedEvent extends DomainEvent {
  type: 'order.created';
  payload: {
    orderId: UUID;
    customerId: UUID;
    customerPhone: PhoneNumber;
    total: Money;
    itemCount: number;
  };
}

export interface OrderUpdatedEvent extends DomainEvent {
  type: 'order.updated';
  payload: {
    orderId: UUID;
    customerId: UUID;
    changes: Record<string, unknown>;
    previousState: Record<string, unknown>;
  };
}

export interface OrderConfirmedEvent extends DomainEvent {
  type: 'order.confirmed';
  payload: {
    orderId: UUID;
    customerId: UUID;
    customerPhone: PhoneNumber;
    total: Money;
    deliveryAddress: string;
    estimatedDeliveryTime: number; // in minutes
  };
}

export interface OrderCancelledEvent extends DomainEvent {
  type: 'order.cancelled';
  payload: {
    orderId: UUID;
    customerId: UUID;
    reason: string;
    cancelledAt: Date;
  };
}

export interface OrderStatusChangedEvent extends DomainEvent {
  type: 'order.status_changed';
  payload: {
    orderId: UUID;
    customerId: UUID;
    customerPhone: PhoneNumber;
    previousStatus: string;
    newStatus: string;
    changedAt: Date;
  };
}

export interface OrderExpiredEvent extends DomainEvent {
  type: 'order.expired';
  payload: {
    orderId: UUID;
    customerId: UUID;
    expiredAt: Date;
  };
}

// ============== Payment Events ==============

export interface PaymentCreatedEvent extends DomainEvent {
  type: 'payment.created';
  payload: {
    paymentId: UUID;
    orderId: UUID;
    amount: Money;
    checkoutUrl: string;
    expiresAt: Date;
  };
}

export interface PaymentCompletedEvent extends DomainEvent {
  type: 'payment.completed';
  payload: {
    paymentId: UUID;
    orderId: UUID;
    amount: Money;
    providerPaymentId: string;
    paidAt: Date;
  };
}

export interface PaymentFailedEvent extends DomainEvent {
  type: 'payment.failed';
  payload: {
    paymentId: UUID;
    orderId: UUID;
    amount: Money;
    reason: string;
    failedAt: Date;
  };
}

export interface PaymentExpiredEvent extends DomainEvent {
  type: 'payment.expired';
  payload: {
    paymentId: UUID;
    orderId: UUID;
    amount: Money;
    expiredAt: Date;
  };
}

// ============== Cart Events ==============

export interface CartItemAddedEvent extends DomainEvent {
  type: 'cart.item_added';
  payload: {
    customerId: UUID;
    productId: UUID;
    productName: string;
    quantity: number;
    modifiers: Array<{
      name: string;
      priceAdjustment: Money;
    }>;
    unitPrice: Money;
  };
}

export interface CartItemRemovedEvent extends DomainEvent {
  type: 'cart.item_removed';
  payload: {
    customerId: UUID;
    productId: UUID;
    productName: string;
    quantity: number;
  };
}

export interface CartClearedEvent extends DomainEvent {
  type: 'cart.cleared';
  payload: {
    customerId: UUID;
    itemCount: number;
  };
}

// ============== Customer Events ==============

export interface CustomerRegisteredEvent extends DomainEvent {
  type: 'customer.registered';
  payload: {
    customerId: UUID;
    phoneNumber: PhoneNumber;
    name?: string;
    registeredAt: Date;
  };
}

export interface CustomerUpdatedEvent extends DomainEvent {
  type: 'customer.updated';
  payload: {
    customerId: UUID;
    changes: Record<string, unknown>;
  };
}

// ============== Admin Events ==============

export interface ProductCreatedEvent extends DomainEvent {
  type: 'product.created';
  payload: {
    productId: UUID;
    name: string;
    basePrice: Money;
    categoryId?: UUID;
    createdBy: PhoneNumber;
  };
}

export interface ProductUpdatedEvent extends DomainEvent {
  type: 'product.updated';
  payload: {
    productId: UUID;
    changes: Record<string, unknown>;
    updatedBy: PhoneNumber;
  };
}

export interface ProductAvailabilityChangedEvent extends DomainEvent {
  type: 'product.availability_changed';
  payload: {
    productId: UUID;
    productName: string;
    isAvailable: boolean;
    changedBy: PhoneNumber;
  };
}

// ============== Notification Events ==============

export interface NotificationSentEvent extends DomainEvent {
  type: 'notification.sent';
  payload: {
    notificationId: UUID;
    recipientType: 'customer' | 'admin';
    recipientPhone: PhoneNumber;
    channel: 'whatsapp';
    messageType: string;
    sentAt: Date;
  };
}

export interface NotificationFailedEvent extends DomainEvent {
  type: 'notification.failed';
  payload: {
    notificationId: UUID;
    recipientType: 'customer' | 'admin';
    recipientPhone: PhoneNumber;
    channel: 'whatsapp';
    messageType: string;
    reason: string;
    failedAt: Date;
  };
}

// ============== Business Hours Events ==============

export interface BusinessOpenedEvent extends DomainEvent {
  type: 'business.opened';
  payload: {
    openedAt: Date;
    nextCloseTime: Date;
  };
}

export interface BusinessClosedEvent extends DomainEvent {
  type: 'business.closed';
  payload: {
    closedAt: Date;
    nextOpenTime?: Date;
  };
}

// ============== Event Type Union ==============

export type OrderEvent =
  | OrderCreatedEvent
  | OrderUpdatedEvent
  | OrderConfirmedEvent
  | OrderCancelledEvent
  | OrderStatusChangedEvent
  | OrderExpiredEvent;

export type PaymentEvent =
  | PaymentCreatedEvent
  | PaymentCompletedEvent
  | PaymentFailedEvent
  | PaymentExpiredEvent;

export type CartEvent =
  | CartItemAddedEvent
  | CartItemRemovedEvent
  | CartClearedEvent;

export type CustomerEvent =
  | CustomerRegisteredEvent
  | CustomerUpdatedEvent;

export type AdminEvent =
  | ProductCreatedEvent
  | ProductUpdatedEvent
  | ProductAvailabilityChangedEvent;

export type NotificationEvent =
  | NotificationSentEvent
  | NotificationFailedEvent;

export type BusinessHoursEvent =
  | BusinessOpenedEvent
  | BusinessClosedEvent;

export type AllEvents =
  | OrderEvent
  | PaymentEvent
  | CartEvent
  | CustomerEvent
  | AdminEvent
  | NotificationEvent
  | BusinessHoursEvent;

// ============== Event Factories ==============

export const EventFactory = {
  createOrderCreatedEvent(payload: OrderCreatedEvent['payload']): OrderCreatedEvent {
    return {
      type: 'order.created',
      payload,
      timestamp: new Date(),
    };
  },

  createOrderStatusChangedEvent(
    payload: OrderStatusChangedEvent['payload']
  ): OrderStatusChangedEvent {
    return {
      type: 'order.status_changed',
      payload,
      timestamp: new Date(),
    };
  },

  createPaymentCompletedEvent(
    payload: PaymentCompletedEvent['payload']
  ): PaymentCompletedEvent {
    return {
      type: 'payment.completed',
      payload,
      timestamp: new Date(),
    };
  },

  createCartItemAddedEvent(payload: CartItemAddedEvent['payload']): CartItemAddedEvent {
    return {
      type: 'cart.item_added',
      payload,
      timestamp: new Date(),
    };
  },
};
