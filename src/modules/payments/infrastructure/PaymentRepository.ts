import { singleton, PgCrudRepository } from '@wabot-dev/framework'
import { Pool } from 'pg'
import { Payment, PAYMENT_STATUS } from '../domain/Payment.ts'
import type { PaymentStatus } from '../domain/Payment.ts'

export interface PaymentRepositoryPort {
  findById(id: string): Promise<Payment | undefined>
  findByOrderId(orderId: string): Promise<Payment | undefined>
  findByProviderPaymentId(providerPaymentId: string): Promise<Payment | undefined>
  findByStatus(status: PaymentStatus): Promise<Payment[]>
  findPendingBefore(date: Date): Promise<Payment[]>
  findAwaitingValidation(): Promise<Payment[]>
  findAwaitingValidationOlderThan(minutes: number): Promise<Payment[]>
  create(payment: Payment): Promise<void>
  update(payment: Payment): Promise<void>
  delete(payment: Payment): Promise<void>
  findAll(): Promise<Payment[]>
}

@singleton()
export class PaymentRepository extends PgCrudRepository<Payment> implements PaymentRepositoryPort {
  constructor(pool: Pool, schema: string = 'order_bot_payments') {
    super(pool, {
      schema,
      table: 'data',
      constructor: Payment,
    })
  }

  async findById(id: string): Promise<Payment | undefined> {
    const item = await this.find(id)
    return item ?? undefined
  }

  async findByOrderId(orderId: string): Promise<Payment | undefined> {
    const results = await this.query(
      `
      SELECT * FROM ${this.table}
      WHERE (data->>'_type') = 'payment'
        AND (data->>'orderId') = $1
      LIMIT 1
    `,
      [orderId],
    )

    return results[0]
  }

  async findByProviderPaymentId(providerPaymentId: string): Promise<Payment | undefined> {
    const results = await this.query(
      `
      SELECT * FROM ${this.table}
      WHERE (data->>'_type') = 'payment'
        AND (data->>'providerPaymentId') = $1
      LIMIT 1
    `,
      [providerPaymentId],
    )

    return results[0]
  }

  async findByStatus(status: PaymentStatus): Promise<Payment[]> {
    return this.query(
      `
      SELECT * FROM ${this.table}
      WHERE (data->>'_type') = 'payment'
        AND (data->>'status') = $1
      ORDER BY created_at DESC
    `,
      [status],
    )
  }

  async findPendingBefore(date: Date): Promise<Payment[]> {
    return this.query(
      `
      SELECT * FROM ${this.table}
      WHERE (data->>'_type') = 'payment'
        AND (data->>'status') = 'pending'
        AND (data->>'expiresAt') IS NOT NULL
        AND (data->>'expiresAt')::timestamp < $1
      ORDER BY created_at ASC
    `,
      [date.toISOString()],
    )
  }

  async findAwaitingValidation(): Promise<Payment[]> {
    return this.query(
      `
      SELECT * FROM ${this.table}
      WHERE (data->>'_type') = 'payment'
        AND (data->>'status') = $1
      ORDER BY created_at ASC
    `,
      [PAYMENT_STATUS.AWAITING_VALIDATION],
    )
  }

  async findAwaitingValidationOlderThan(minutes: number): Promise<Payment[]> {
    const cutoffDate = new Date()
    cutoffDate.setMinutes(cutoffDate.getMinutes() - minutes)

    return this.query(
      `
      SELECT * FROM ${this.table}
      WHERE (data->>'_type') = 'payment'
        AND (data->>'status') = $1
        AND (
          (data->>'createdAt')::timestamp < $2
          OR (data->>'lastReminderSentAt') IS NOT NULL 
             AND (data->>'lastReminderSentAt')::timestamp < $2
        )
      ORDER BY created_at ASC
    `,
      [PAYMENT_STATUS.AWAITING_VALIDATION, cutoffDate.toISOString()],
    )
  }
}
