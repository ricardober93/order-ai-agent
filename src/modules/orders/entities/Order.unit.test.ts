import test from 'node:test'
import assert from 'node:assert/strict'
import { Order } from './Order.ts'
import { OrderStateError, ValidationError } from '../../shared/errors.ts'
import { ORDER_STATUS, SERVICE_MODE } from '../types/OrderTypes.ts'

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
  assert.equal(order.status, ORDER_STATUS.AWAITING_DEPOSIT)
  assert.equal(order.depositAmount, 6000)
  assert.equal(order.remainingAmount, 6000)
  assert.equal(order.depositPaid, false)

  order.markDepositAsPaid()
  assert.equal(order.status, ORDER_STATUS.PENDING_PAYMENT)
  assert.equal(order.depositPaid, true)

  order.markAsPaid()
  order.startPreparation()
  order.markAsReady()
  order.markAsInTransit()
  order.markAsDelivered()

  assert.equal(order.status, ORDER_STATUS.DELIVERED)
})

test('Order: invalid transition throws OrderStateError', () => {
  const order = buildCartOrder()
  assert.throws(() => order.markAsPaid(), OrderStateError)
})

test('Order: expiration and retry flow works', () => {
  const order = buildCartOrder()
  order.confirmOrder('Calle 1 # 2-3', 1000)

  assert.equal(order.status, ORDER_STATUS.AWAITING_DEPOSIT)

  order.markAsExpired()
  assert.equal(order.status, ORDER_STATUS.EXPIRED)
  assert.equal(order.paymentStatus, 'expired')

  order.retryPayment()
  assert.equal(order.status, ORDER_STATUS.AWAITING_DEPOSIT)
  assert.equal(order.paymentStatus, 'pending')
  assert.ok(order.expiresAt instanceof Date)
})

test('Order: deposit amount is exactly 50% of total', () => {
  const order = buildCartOrder()
  order.confirmOrder('Calle 1 # 2-3', 0)

  assert.equal(order.total, 10000)
  assert.equal(order.depositAmount, 5000)
  assert.equal(order.remainingAmount, 5000)
})

test('Order: total includes delivery fee on confirmation', () => {
  const order = buildCartOrder()
  order.confirmOrder('Calle 1 # 2-3', 2500)
  assert.equal(order.total, 12500)
  assert.equal(order.depositAmount, 6250)
  assert.equal(order.remainingAmount, 6250)
})

test('Order: pickup orders can skip delivery and cannot go in_transit', () => {
  const order = buildCartOrder()
  order.confirmOrder('', 0, SERVICE_MODE.PICKUP)
  order.markDepositAsPaid()
  order.markAsPaid()
  order.startPreparation()
  order.markAsReady()

  assert.throws(() => order.markAsInTransit(), ValidationError)

  order.markAsDelivered()
  assert.equal(order.status, ORDER_STATUS.DELIVERED)
  assert.equal(order.serviceMode, SERVICE_MODE.PICKUP)
})

test('Order: cancellation allowed before delivered and forbidden after delivered', () => {
  const pendingOrder = buildCartOrder()
  pendingOrder.cancel('Cliente canceló')
  assert.equal(pendingOrder.status, ORDER_STATUS.CANCELLED)

  const deliveredOrder = buildCartOrder()
  deliveredOrder.confirmOrder('Calle 1 # 2-3', 1000)
  deliveredOrder.markDepositAsPaid()
  deliveredOrder.markAsPaid()
  deliveredOrder.startPreparation()
  deliveredOrder.markAsReady()
  deliveredOrder.markAsInTransit()
  deliveredOrder.markAsDelivered()

  assert.throws(() => deliveredOrder.cancel('Late cancel'), ValidationError)
})

test('Order: validate deposit amount returns correct result', () => {
  const order = buildCartOrder()
  order.confirmOrder('Calle 1 # 2-3', 0)

  assert.equal(order.validateDepositAmount(5000), 'valid')
  assert.equal(order.validateDepositAmount(3000), 'less')
  assert.equal(order.validateDepositAmount(7000), 'over')
})

test('Order: canModifySize returns false after deposit paid', () => {
  const order = buildCartOrder()
  order.confirmOrder('Calle 1 # 2-3', 0)

  assert.equal(order.canModifySize(), true)

  order.markDepositAsPaid()

  assert.equal(order.canModifySize(), false)
})

test('Order: cannot transition from awaiting_deposit directly to paid', () => {
  const order = buildCartOrder()
  order.confirmOrder('Calle 1 # 2-3', 0)

  assert.throws(() => order.markAsPaid(), OrderStateError)
})
