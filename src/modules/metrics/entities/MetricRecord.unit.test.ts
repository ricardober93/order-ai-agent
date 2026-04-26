import test from 'node:test'
import assert from 'node:assert/strict'
import { MetricRecord } from '../entities/MetricRecord.ts'

test('MetricRecord: conversationClosed factory creates correct record', () => {
  const record = MetricRecord.conversationClosed('cust-1', 'order-1', 15000, 3)

  assert.equal(record.metricType, 'conversation_closed')
  assert.equal(record.customerId, 'cust-1')
  assert.equal(record.orderId, 'order-1')
  assert.equal(record.metadata.total, 15000)
  assert.equal(record.metadata.itemCount, 3)
  assert.ok(record.timestamp instanceof Date)
})

test('MetricRecord: conversationAbandoned factory creates correct record', () => {
  const record = MetricRecord.conversationAbandoned('cust-1', {
    lastActivityAt: new Date().toISOString(),
    lastState: 'cart',
    cartValue: 10000,
  })

  assert.equal(record.metricType, 'conversation_abandoned')
  assert.equal(record.customerId, 'cust-1')
  assert.equal(record.metadata.lastState, 'cart')
  assert.equal(record.metadata.cartValue, 10000)
})

test('MetricRecord: conversationWithHuman factory creates correct record', () => {
  const record = MetricRecord.conversationWithHuman('cust-1', '+573009999999', 'admin help')

  assert.equal(record.metricType, 'conversation_with_human')
  assert.equal(record.customerId, 'cust-1')
  assert.equal(record.metadata.adminPhone, '+573009999999')
  assert.equal(record.metadata.reason, 'admin help')
})

test('MetricRecord: orderCreated factory creates correct record', () => {
  const record = MetricRecord.orderCreated('cust-1', 'order-1', 25000, 5, 'delivery')

  assert.equal(record.metricType, 'order_created')
  assert.equal(record.customerId, 'cust-1')
  assert.equal(record.orderId, 'order-1')
  assert.equal(record.metadata.total, 25000)
  assert.equal(record.metadata.itemCount, 5)
  assert.equal(record.metadata.serviceMode, 'delivery')
})

test('MetricRecord: paymentCompleted factory creates correct record', () => {
  const record = MetricRecord.paymentCompleted('order-1', 30000, 'cust-1', 'bold')

  assert.equal(record.metricType, 'payment_completed')
  assert.equal(record.orderId, 'order-1')
  assert.equal(record.customerId, 'cust-1')
  assert.equal(record.metadata.amount, 30000)
  assert.equal(record.metadata.provider, 'bold')
})
