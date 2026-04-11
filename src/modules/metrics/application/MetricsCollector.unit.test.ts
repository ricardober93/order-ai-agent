import test from 'node:test'
import assert from 'node:assert/strict'
import { MetricsCollector } from './MetricsCollector.ts'
import { MetricRecord } from '../domain/MetricRecord.ts'
import { Order } from '../../orders/domain/Order.ts'
import { ORDER_STATUS } from '../../orders/domain/OrderTypes.ts'

// Mock repository
function buildMockRepo() {
  const records: MetricRecord[] = []
  return {
    records,
    async create(record: MetricRecord) {
      records.push(record)
    },
  }
}

function buildOrder() {
  return new Order({
    _type: 'order',
    id: 'order-1',
    createdAt: Date.now(),
    customerId: 'cust-1',
    customerPhone: '+573001234567',
    status: ORDER_STATUS.PENDING_PAYMENT,
    items: [
      {
        orderId: 'order-1',
        productSnapshot: {
          id: 'prod-1',
          name: 'Test Product',
          description: 'Test',
          basePrice: 5000,
          isAvailable: true,
          modifierGroups: [],
        },
        quantity: 2,
        selectedModifiers: [],
        unitPrice: 5000,
        subtotal: 10000,
      },
    ],
    total: 10000,
    deliveryAddress: 'Test Address',
    deliveryFee: 0,
    serviceMode: 'delivery',
  })
}

test('MetricsCollector: trackConversationClosed creates metric', async () => {
  const mockRepo = buildMockRepo()
  const collector = new MetricsCollector(mockRepo as any)
  const order = buildOrder()

  await collector.trackConversationClosed('cust-1', order)

  assert.equal(mockRepo.records.length, 1)
  assert.equal(mockRepo.records[0].metricType, 'conversation_closed')
  assert.equal(mockRepo.records[0].customerId, 'cust-1')
  assert.equal(mockRepo.records[0].orderId, 'order-1')
  assert.deepEqual(mockRepo.records[0].metadata, { total: 10000, itemCount: 2 })
})

test('MetricsCollector: trackOrderCreated creates metric', async () => {
  const mockRepo = buildMockRepo()
  const collector = new MetricsCollector(mockRepo as any)
  const order = buildOrder()

  await collector.trackOrderCreated('cust-1', order)

  assert.equal(mockRepo.records.length, 1)
  assert.equal(mockRepo.records[0].metricType, 'order_created')
  assert.equal(mockRepo.records[0].customerId, 'cust-1')
  assert.equal(mockRepo.records[0].orderId, 'order-1')
})

test('MetricsCollector: trackConversationAbandoned creates metric', async () => {
  const mockRepo = buildMockRepo()
  const collector = new MetricsCollector(mockRepo as any)

  await collector.trackConversationAbandoned('cust-1', {
    lastActivityAt: new Date().toISOString(),
    lastState: 'cart',
    cartValue: 15000,
  })

  assert.equal(mockRepo.records.length, 1)
  assert.equal(mockRepo.records[0].metricType, 'conversation_abandoned')
  assert.equal(mockRepo.records[0].customerId, 'cust-1')
  assert.equal(mockRepo.records[0].metadata.lastState, 'cart')
  assert.equal(mockRepo.records[0].metadata.cartValue, 15000)
})

test('MetricsCollector: trackConversationWithHuman creates metric', async () => {
  const mockRepo = buildMockRepo()
  const collector = new MetricsCollector(mockRepo as any)

  await collector.trackConversationWithHuman('cust-1', '+573009999999', 'admin order detail')

  assert.equal(mockRepo.records.length, 1)
  assert.equal(mockRepo.records[0].metricType, 'conversation_with_human')
  assert.equal(mockRepo.records[0].customerId, 'cust-1')
  assert.equal(mockRepo.records[0].metadata.adminPhone, '+573009999999')
})

test('MetricsCollector: trackPaymentCompleted creates metric', async () => {
  const mockRepo = buildMockRepo()
  const collector = new MetricsCollector(mockRepo as any)

  await collector.trackPaymentCompleted('order-1', 25000, 'cust-1', 'bold')

  assert.equal(mockRepo.records.length, 1)
  assert.equal(mockRepo.records[0].metricType, 'payment_completed')
  assert.equal(mockRepo.records[0].orderId, 'order-1')
  assert.equal(mockRepo.records[0].customerId, 'cust-1')
  assert.equal(mockRepo.records[0].metadata.amount, 25000)
  assert.equal(mockRepo.records[0].metadata.provider, 'bold')
})

test('MetricsCollector: track methods do not throw on repo error', async () => {
  const errorRepo = {
    async create() {
      throw new Error('db error')
    },
  }
  const collector = new MetricsCollector(errorRepo as any)
  const order = buildOrder()

  // Should not throw
  await collector.trackConversationClosed('cust-1', order)
  await collector.trackOrderCreated('cust-1', order)
  await collector.trackConversationAbandoned('cust-1', { lastActivityAt: new Date().toISOString() })
  await collector.trackConversationWithHuman('cust-1', '+573009999999')
  await collector.trackPaymentCompleted('order-1', 10000, 'cust-1', 'bold')
})
