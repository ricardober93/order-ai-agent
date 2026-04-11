// Metric Repository - Wabot Pattern

import { singleton, PgCrudRepository } from '@wabot-dev/framework'
import { Pool } from 'pg'
import { MetricRecord } from '../domain/MetricRecord.ts'
import type { MetricType, TimePeriod } from '../domain/MetricTypes.ts'

@singleton()
export class MetricRepository extends PgCrudRepository<MetricRecord> {
  constructor(pool: Pool) {
    super(pool, {
      schema: 'order_bot_metrics',
      table: 'data',
      constructor: MetricRecord,
    })
  }

  async findByPeriod(period: TimePeriod): Promise<MetricRecord[]> {
    const { start, end } = this.periodToRange(period)
    const result = await this.pool.query(
      `
      SELECT * FROM order_bot_metrics.data
      WHERE (data->>'_type') = 'metric'
        AND (data->>'timestamp') >= $1
        AND (data->>'timestamp') < $2
      ORDER BY (data->>'timestamp') ASC
    `,
      [start.toISOString(), end.toISOString()],
    )
    return result.rows.map((row) => this.fromRow(row))
  }

  async findByType(type: MetricType, period: TimePeriod): Promise<MetricRecord[]> {
    const { start, end } = this.periodToRange(period)
    const result = await this.pool.query(
      `
      SELECT * FROM order_bot_metrics.data
      WHERE (data->>'_type') = 'metric'
        AND (data->>'metricType') = $1
        AND (data->>'timestamp') >= $2
        AND (data->>'timestamp') < $3
      ORDER BY (data->>'timestamp') ASC
    `,
      [type, start.toISOString(), end.toISOString()],
    )
    return result.rows.map((row) => this.fromRow(row))
  }

  async findByCustomerId(customerId: string): Promise<MetricRecord[]> {
    const result = await this.pool.query(
      `
      SELECT * FROM order_bot_metrics.data
      WHERE (data->>'_type') = 'metric'
        AND (data->>'customerId') = $1
      ORDER BY (data->>'timestamp') DESC
    `,
      [customerId],
    )
    return result.rows.map((row) => this.fromRow(row))
  }

  async findLatestByCustomer(customerId: string): Promise<MetricRecord | undefined> {
    const result = await this.pool.query(
      `
      SELECT * FROM order_bot_metrics.data
      WHERE (data->>'_type') = 'metric'
        AND (data->>'customerId') = $1
      ORDER BY (data->>'timestamp') DESC
      LIMIT 1
    `,
      [customerId],
    )
    if (result.rows.length === 0) return undefined
    return this.fromRow(result.rows[0])
  }

  async getAggregation(period: TimePeriod): Promise<{
    totalClosed: number
    totalAbandoned: number
    totalWithHuman: number
    totalOrders: number
    totalPayments: number
    totalRevenue: number
  }> {
    const { start, end } = this.periodToRange(period)
    const result = await this.pool.query(
      `
      SELECT
        COUNT(*) FILTER (WHERE data->>'metricType' = 'conversation_closed') as total_closed,
        COUNT(*) FILTER (WHERE data->>'metricType' = 'conversation_abandoned') as total_abandoned,
        COUNT(*) FILTER (WHERE data->>'metricType' = 'conversation_with_human') as total_with_human,
        COUNT(*) FILTER (WHERE data->>'metricType' = 'order_created') as total_orders,
        COUNT(*) FILTER (WHERE data->>'metricType' = 'payment_completed') as total_payments,
        COALESCE(SUM(CASE WHEN data->>'metricType' = 'conversation_closed'
          THEN (data->'metadata'->>'total')::numeric ELSE 0 END), 0) as total_revenue
      FROM order_bot_metrics.data
      WHERE (data->>'_type') = 'metric'
        AND (data->>'timestamp') >= $1
        AND (data->>'timestamp') < $2
    `,
      [start.toISOString(), end.toISOString()],
    )

    const row = result.rows[0]
    return {
      totalClosed: parseInt(row.total_closed, 10),
      totalAbandoned: parseInt(row.total_abandoned, 10),
      totalWithHuman: parseInt(row.total_with_human, 10),
      totalOrders: parseInt(row.total_orders, 10),
      totalPayments: parseInt(row.total_payments, 10),
      totalRevenue: Math.round(parseFloat(row.total_revenue) || 0),
    }
  }

  private fromRow(row: { id: string; data: Record<string, unknown>; created_at: Date; updated_at: Date }): MetricRecord {
    const record = new MetricRecord(row.data as any)
    record['id'] = row.id
    return record
  }

  private periodToRange(period: TimePeriod): { start: Date; end: Date } {
    const end = new Date()
    const start = new Date()

    if (period === 'today') {
      start.setHours(0, 0, 0, 0)
      end.setHours(23, 59, 59, 999)
    } else if (period === 'yesterday') {
      start.setDate(start.getDate() - 1)
      start.setHours(0, 0, 0, 0)
      end.setDate(end.getDate() - 1)
      end.setHours(23, 59, 59, 999)
    } else if (period === 'week') {
      start.setDate(start.getDate() - 7)
    }

    return { start, end }
  }
}
