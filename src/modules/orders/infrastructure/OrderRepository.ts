// Order Repository - Wabot Pattern
// Extends PgCrudRepository with custom JSONB queries

import { singleton } from '@wabot-dev/framework'
import { PgCrudRepository } from '@wabot-dev/framework'
import { Order } from '../domain/Order.ts'
import type { OrderStatus } from '../domain/OrderTypes.ts'
import { Pool } from 'pg'

@singleton()
export class OrderRepository extends PgCrudRepository<Order> {
  constructor(pool: Pool, schema: string = 'order_bot_orders') {
    super(pool, {
      schema,
      table: 'data',
      constructor: Order,
    })
  }

  async findById(id: string): Promise<Order | undefined> {
    const item = await this.find(id)
    return item ?? undefined
  }

  // Find by customer
  async findByCustomer(customerId: string): Promise<Order[]> {
    return this.query(
      `
      SELECT * FROM ${this.table}
      WHERE (data->>'_type') = 'order'
        AND (data->>'customerId') = $1
      ORDER BY created_at DESC
    `,
      [customerId],
    )
  }

  // Find by status
  async findByStatus(status: OrderStatus): Promise<Order[]> {
    return this.query(
      `
      SELECT * FROM ${this.table}
      WHERE (data->>'_type') = 'order'
        AND (data->>'status') = $1
      ORDER BY created_at DESC
    `,
      [status],
    )
  }

  // Find pending payment orders (for expiration check)
  async findPendingPayments(): Promise<Order[]> {
    return this.query(
      `
      SELECT * FROM ${this.table}
      WHERE (data->>'_type') = 'order'
        AND (data->>'status') = 'pending_payment'
    `,
      [],
    )
  }

  // Find expired orders (for cleanup)
  async findExpiredBefore(date: Date): Promise<Order[]> {
    return this.query(
      `
      SELECT * FROM ${this.table}
      WHERE (data->>'_type') = 'order'
        AND (data->>'expiresAt') IS NOT NULL
        AND (data->>'expiresAt')::timestamp < $1
        AND (data->>'status') = 'pending_payment'
    `,
      [date.toISOString()],
    )
  }

  // Find today's orders
  async findToday(): Promise<Order[]> {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const tomorrow = new Date(today)
    tomorrow.setDate(tomorrow.getDate() + 1)

    return this.query(
      `
      SELECT * FROM ${this.table}
      WHERE (data->>'_type') = 'order'
        AND created_at >= $1
        AND created_at < $2
      ORDER BY created_at DESC
    `,
      [today.toISOString(), tomorrow.toISOString()],
    )
  }

  // Find active orders (for admin dashboard)
  async findActive(): Promise<Order[]> {
    return this.query(
      `
      SELECT * FROM ${this.table}
      WHERE (data->>'_type') = 'order'
        AND (data->>'status') IN ('paid', 'preparing', 'ready', 'in_transit')
      ORDER BY created_at ASC
    `,
      [],
    )
  }

  // Find by payment ID
  async findByPaymentId(paymentId: string): Promise<Order | undefined> {
    const results = await this.query(
      `
      SELECT * FROM ${this.table}
      WHERE (data->>'_type') = 'order'
        AND (data->>'paymentId') = $1
      LIMIT 1
    `,
      [paymentId],
    )

    return results[0]
  }

  // Search orders by customer phone
  async searchByPhone(phone: string): Promise<Order[]> {
    return this.query(
      `
      SELECT * FROM ${this.table}
      WHERE (data->>'_type') = 'order'
        AND (data->>'customerPhone') ILIKE $1
      ORDER BY created_at DESC
    `,
      [`%${phone}%`],
    )
  }

  // Get order statistics
  async getStatistics(
    startDate: Date,
    endDate: Date,
  ): Promise<{
    total: number
    byStatus: Record<string, number>
    totalRevenue: number
  }> {
    const result = await this.pool.query(
      `
      SELECT
        COUNT(*) as total,
        (data->>'status') as status,
        SUM((data->>'total')::numeric) as revenue
      FROM ${this.table}
      WHERE (data->>'_type') = 'order'
        AND created_at >= $1
        AND created_at < $2
      GROUP BY (data->>'status')
    `,
      [startDate.toISOString(), endDate.toISOString()],
    )

    const byStatus: Record<string, number> = {}
    let totalRevenue = 0

    for (const row of result.rows) {
      byStatus[row.status] = parseInt(row.total, 10)
      totalRevenue += parseFloat(row.revenue) || 0
    }

    return {
      total: Object.values(byStatus).reduce((a, b) => a + b, 0),
      byStatus,
      totalRevenue,
    }
  }
}
