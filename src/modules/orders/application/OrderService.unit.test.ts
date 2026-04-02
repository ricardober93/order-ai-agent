import test from 'node:test'
import assert from 'node:assert/strict'
import {
  OrderService,
  type NotificationServicePort,
  type OrderRepositoryPort,
} from './OrderService.ts'
import { Order } from '../domain/Order.ts'
import { ValidationError } from '../../shared/errors.ts'
import { ORDER_STATUS, type OrderStatus } from '../domain/OrderTypes.ts'
import { SERVICE_MODE } from '../domain/OrderTypes.ts'

function buildOrder(status: OrderStatus, overrides: Record<string, unknown> = {}) {
  return new Order({
    _type: 'order',
    id: `${status}-id`,
    createdAt: Date.now(),
    customerId: 'cust-ord-1',
    customerPhone: '+573001234567',
    status,
    items: [
      {
        orderId: '',
        productSnapshot: {
          id: 'prod-1',
          name: 'Pan',
          basePrice: 3000,
        },
        quantity: 1,
        selectedModifiers: [],
        unitPrice: 3000,
        subtotal: 3000,
      },
    ],
    total: 3000,
    deliveryAddress: 'Calle 1',
    deliveryFee: 0,
    ...overrides,
  })
}

function buildRepo(overrides: Partial<OrderRepositoryPort>): OrderRepositoryPort {
  return {
    findById: async () => undefined,
    findToday: async () => [],
    findByStatus: async () => [],
    findByCustomer: async () => [],
    findAll: async () => [],
    update: async () => {},
    findByPaymentId: async () => undefined,
    findExpiredBefore: async () => [],
    getStatistics: async () => ({ total: 0, byStatus: {}, totalRevenue: 0 }),
    searchByPhone: async () => [],
    findActive: async () => [],
    ...overrides,
  }
}

function buildNotifications(overrides: Partial<NotificationServicePort>): NotificationServicePort {
  return {
    notifyOrderStatusChange: async () => {},
    notifyNewPaidOrder: async () => {},
    notifyPaymentExpired: async () => {},
    ...overrides,
  }
}

test('OrderService: updateOrderStatus follows valid path', async () => {
  const order = buildOrder(ORDER_STATUS.PAID)
  let updated = 0
  let notified = 0

  const service = new OrderService(
    buildRepo({
      findById: async () => order,
      update: async () => {
        updated += 1
      },
    }),
    buildNotifications({
      notifyOrderStatusChange: async () => {
        notified += 1
      },
    }),
  )

  const out = await service.updateOrderStatus({
    orderId: order.id,
    newStatus: ORDER_STATUS.PREPARING,
  })
  assert.equal(out.status, ORDER_STATUS.PREPARING)
  assert.equal(updated, 1)
  assert.equal(notified, 1)
})

test('OrderService: invalid manual status transition is rejected', async () => {
  const order = buildOrder(ORDER_STATUS.PAID)

  const service = new OrderService(
    buildRepo({
      findById: async () => order,
    }),
    buildNotifications({}),
  )

  await assert.rejects(
    () => service.updateOrderStatus({ orderId: order.id, newStatus: ORDER_STATUS.EXPIRED }),
    ValidationError,
  )
})

test('OrderService: pickup orders cannot be moved to in_transit', async () => {
  const order = buildOrder(ORDER_STATUS.READY, {
    serviceMode: SERVICE_MODE.PICKUP,
  })

  const service = new OrderService(
    buildRepo({
      findById: async () => order,
    }),
    buildNotifications({}),
  )

  await assert.rejects(
    () => service.updateOrderStatus({ orderId: order.id, newStatus: ORDER_STATUS.IN_TRANSIT }),
    ValidationError,
  )
})

test('OrderService: markOrderAsPaid is idempotent for already paid orders', async () => {
  const order = buildOrder(ORDER_STATUS.PAID, { paymentStatus: 'completed' })
  let updated = 0
  let notified = 0

  const service = new OrderService(
    buildRepo({
      findByPaymentId: async () => order,
      update: async () => {
        updated += 1
      },
    }),
    buildNotifications({
      notifyNewPaidOrder: async () => {
        notified += 1
      },
    }),
  )

  const out = await service.markOrderAsPaid('PAY_1')
  assert.equal(out.status, ORDER_STATUS.PAID)
  assert.equal(updated, 0)
  assert.equal(notified, 0)
})

test('OrderService: cancelOrder updates and returns order', async () => {
  const order = buildOrder(ORDER_STATUS.PENDING_PAYMENT)
  let updated = 0

  const service = new OrderService(
    buildRepo({
      findById: async () => order,
      update: async () => {
        updated += 1
      },
    }),
    buildNotifications({}),
  )

  const out = await service.cancelOrder(order.id, 'User requested')
  assert.equal(out.status, ORDER_STATUS.CANCELLED)
  assert.equal(updated, 1)
})

test('OrderService: processExpiredPayments marks only pending orders as expired', async () => {
  const pending = buildOrder(ORDER_STATUS.PENDING_PAYMENT, {
    expiresAt: new Date(Date.now() - 60_000).toISOString(),
  })
  const paid = buildOrder(ORDER_STATUS.PAID, { id: 'paid-id' })
  let updated = 0
  let expiredNotified = 0

  const service = new OrderService(
    buildRepo({
      findExpiredBefore: async () => [pending, paid],
      update: async () => {
        updated += 1
      },
      findById: async () => pending,
    }),
    buildNotifications({
      notifyPaymentExpired: async () => {
        expiredNotified += 1
      },
    }),
  )

  const processed = await service.processExpiredPayments()
  assert.equal(processed, 2)
  assert.equal(updated, 1)
  assert.equal(expiredNotified, 1)
  assert.equal(pending.status, ORDER_STATUS.EXPIRED)
})

test('OrderService: listOrders delegates by filters', async () => {
  const sample = [buildOrder(ORDER_STATUS.PAID)]
  let called: string | undefined
  const service = new OrderService(
    buildRepo({
      findToday: async () => {
        called = 'today'
        return sample
      },
      findByStatus: async () => {
        called = 'status'
        return sample
      },
      findByCustomer: async () => {
        called = 'customer'
        return sample
      },
      findAll: async () => {
        called = 'all'
        return sample
      },
    }),
    buildNotifications({}),
  )

  await service.listOrders({ today: true })
  assert.equal(called, 'today')
  await service.listOrders({ status: ORDER_STATUS.PAID })
  assert.equal(called, 'status')
  await service.listOrders({ customerId: 'cust-ord-1' })
  assert.equal(called, 'customer')
  await service.listOrders()
  assert.equal(called, 'all')
})
