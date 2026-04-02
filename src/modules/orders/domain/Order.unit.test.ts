import test from 'node:test'
import assert from 'node:assert/strict'
import { Order } from './Order.ts'
import { OrderStateError, ValidationError } from '../../shared/errors.ts'
import { SERVICE_MODE } from './OrderTypes.ts'

function buildCartOrder() {
  return new Order({
    _type: 'order',
    customerId: 'cust-1',
    customerPhone: '+573001234567',
    status: 'cart',
    items: [
      {
        orderId: '',
        productSnapshot: {
          id: 'prod-1',
          name: 'Pan campesino',
          basePrice: 5000,
        },
        quantity: 2,
        selectedModifiers: [],
        unitPrice: 5000,
        subtotal: 10000,
      },
    ],
    total: 10000,
    deliveryAddress: 'Calle 1 # 2-3',
    deliveryFee: 0,
  })
}

test('Order: valid transition chain reaches delivered', () => {
  const order = buildCartOrder()
  order.confirmOrder('Calle 1 # 2-3', 2000)
  order.markAsPaid()
  order.startPreparation()
  order.markAsReady()
  order.markAsInTransit()
  order.markAsDelivered()

  assert.equal(order.status, 'delivered')
})

test('Order: invalid transition throws OrderStateError', () => {
  const order = buildCartOrder()
  assert.throws(() => order.markAsPaid(), OrderStateError)
})

test('Order: expiration and retry flow works', () => {
  const order = buildCartOrder()
  order.confirmOrder('Calle 1 # 2-3', 1000)

  order.markAsExpired()
  assert.equal(order.status, 'expired')
  assert.equal(order.paymentStatus, 'expired')

  order.retryPayment()
  assert.equal(order.status, 'pending_payment')
  assert.equal(order.paymentStatus, 'pending')
  assert.ok(order.expiresAt instanceof Date)
})

test('Order: total includes delivery fee on confirmation', () => {
  const order = buildCartOrder()
  order.confirmOrder('Calle 1 # 2-3', 2500)
  assert.equal(order.total, 12500)
})

test('Order: pickup orders can skip delivery and cannot go in_transit', () => {
  const order = buildCartOrder()
  order.confirmOrder('', 0, SERVICE_MODE.PICKUP)
  order.markAsPaid()
  order.startPreparation()
  order.markAsReady()

  assert.throws(() => order.markAsInTransit(), ValidationError)

  order.markAsDelivered()
  assert.equal(order.status, 'delivered')
  assert.equal(order.serviceMode, SERVICE_MODE.PICKUP)
})

test('Order: cancellation allowed before delivered and forbidden after delivered', () => {
  const pendingOrder = buildCartOrder()
  pendingOrder.cancel('Cliente canceló')
  assert.equal(pendingOrder.status, 'cancelled')

  const deliveredOrder = buildCartOrder()
  deliveredOrder.confirmOrder('Calle 1 # 2-3', 1000)
  deliveredOrder.markAsPaid()
  deliveredOrder.startPreparation()
  deliveredOrder.markAsReady()
  deliveredOrder.markAsInTransit()
  deliveredOrder.markAsDelivered()

  assert.throws(() => deliveredOrder.cancel('Late cancel'), ValidationError)
})
