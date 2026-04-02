import test from 'node:test'
import assert from 'node:assert/strict'
import { Payment, mapBoldPaymentStatus, PAYMENT_STATUS } from './Payment.ts'

test('Payment: maps Bold states to local payment states', () => {
  assert.equal(mapBoldPaymentStatus('ACTIVE'), PAYMENT_STATUS.PENDING)
  assert.equal(mapBoldPaymentStatus('SALE_APPROVED'), PAYMENT_STATUS.COMPLETED)
  assert.equal(mapBoldPaymentStatus('SALE_REJECTED'), PAYMENT_STATUS.FAILED)
  assert.equal(mapBoldPaymentStatus('EXPIRED'), PAYMENT_STATUS.EXPIRED)
  assert.equal(mapBoldPaymentStatus('VOID_APPROVED'), PAYMENT_STATUS.REFUNDED)
})

test('Payment: attach link and complete flow updates status and timestamps', () => {
  const payment = new Payment({
    _type: 'payment',
    orderId: 'order-1',
    provider: 'bold',
    amount: 15000,
    currency: 'COP',
    status: PAYMENT_STATUS.PENDING,
  })

  payment.attachCheckoutLink('LNK_123', 'https://checkout.bold.co/LNK_123', new Date('2026-04-01T10:00:00.000Z'))
  assert.equal(payment.providerPaymentId, 'LNK_123')
  assert.equal(payment.checkoutUrl, 'https://checkout.bold.co/LNK_123')
  assert.equal(payment.status, PAYMENT_STATUS.PENDING)

  payment.markAsCompleted('SALE_123', new Date('2026-04-01T10:02:00.000Z'))
  assert.equal(payment.status, PAYMENT_STATUS.COMPLETED)
  assert.equal(payment.providerPaymentId, 'SALE_123')
  assert.ok(payment.paidAt instanceof Date)
})

test('Payment: failed and expired states update lifecycle fields', () => {
  const failedPayment = new Payment({
    _type: 'payment',
    orderId: 'order-2',
    provider: 'bold',
    amount: 20000,
    currency: 'COP',
    status: PAYMENT_STATUS.PENDING,
  })

  failedPayment.markAsFailed('rejected by processor')
  assert.equal(failedPayment.status, PAYMENT_STATUS.FAILED)
  assert.equal(failedPayment.metadata?.failureReason, 'rejected by processor')

  const expiredPayment = new Payment({
    _type: 'payment',
    orderId: 'order-3',
    provider: 'bold',
    amount: 20000,
    currency: 'COP',
    status: PAYMENT_STATUS.PENDING,
  })

  expiredPayment.markAsExpired(new Date('2026-04-01T10:30:00.000Z'))
  assert.equal(expiredPayment.status, PAYMENT_STATUS.EXPIRED)
  assert.ok(expiredPayment.expiresAt instanceof Date)
})
