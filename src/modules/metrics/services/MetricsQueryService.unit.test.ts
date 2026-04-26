import test from 'node:test'
import assert from 'node:assert/strict'
import { MetricsQueryService } from './MetricsQueryService.ts'
import { MetricRecord } from '../entities/MetricRecord.ts'
import type { TimePeriod } from '../types/MetricTypes.ts'

// Mock repository with aggregation
function buildMockRepo(aggregation: {
  totalClosed: number
  totalAbandoned: number
  totalWithHuman: number
  totalOrders: number
  totalPayments: number
  totalRevenue: number
}) {
  return {
    aggregation,
    async getAggregation(_period: TimePeriod) {
      return aggregation
    },
  }
}

test('MetricsQueryService: getSummary calculates correctly with data', async () => {
  const mockRepo = buildMockRepo({
    totalClosed: 10,
    totalAbandoned: 3,
    totalWithHuman: 2,
    totalOrders: 10,
    totalPayments: 8,
    totalRevenue: 50000,
  })
  const service = new MetricsQueryService(mockRepo as any)

  const summary = await service.getSummary('today')

  assert.equal(summary.totalClosed, 10)
  assert.equal(summary.totalAbandoned, 3)
  assert.equal(summary.totalWithHuman, 2)
  assert.equal(summary.totalOrders, 10)
  assert.equal(summary.totalPayments, 8)
  assert.equal(summary.revenue, 50000)
  assert.equal(summary.ticketAverage, 5000) // 50000 / 10
  assert.equal(summary.conversionRate, 10 / 13) // 10 / (10 + 3)
})

test('MetricsQueryService: getSummary handles zero data', async () => {
  const mockRepo = buildMockRepo({
    totalClosed: 0,
    totalAbandoned: 0,
    totalWithHuman: 0,
    totalOrders: 0,
    totalPayments: 0,
    totalRevenue: 0,
  })
  const service = new MetricsQueryService(mockRepo as any)

  const summary = await service.getSummary('today')

  assert.equal(summary.totalClosed, 0)
  assert.equal(summary.ticketAverage, 0)
  assert.equal(summary.conversionRate, 0)
})

test('MetricsQueryService: getSummary works for different periods', async () => {
  const mockRepo = buildMockRepo({
    totalClosed: 50,
    totalAbandoned: 10,
    totalWithHuman: 8,
    totalOrders: 50,
    totalPayments: 45,
    totalRevenue: 200000,
  })
  const service = new MetricsQueryService(mockRepo as any)

  const weekSummary = await service.getSummary('week')
  assert.equal(weekSummary.totalClosed, 50)
  assert.equal(weekSummary.period, 'week')
})
