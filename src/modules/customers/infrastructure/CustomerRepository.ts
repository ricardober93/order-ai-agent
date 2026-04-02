// Customer Repository - Wabot Pattern
// Extends PgCrudRepository with custom JSONB queries

import { singleton } from '@wabot-dev/framework'
import { PgCrudRepository } from '@wabot-dev/framework'
import { Customer } from '../domain/Customer.ts'
import { Pool } from 'pg'
import { NotFoundError } from '../../shared/errors.ts'

@singleton()
export class CustomerRepository extends PgCrudRepository<Customer> {
  constructor(pool: Pool, schema: string = 'order_bot_customers') {
    super(pool, {
      schema,
      table: 'data',
      constructor: Customer,
    })
  }

  async findById(id: string): Promise<Customer | undefined> {
    const item = await this.find(id)
    return item ?? undefined
  }

  // Find by phone number
  async findByPhone(phoneNumber: string): Promise<Customer | undefined> {
    const results = await this.query(
      `
      SELECT * FROM ${this.table}
      WHERE (data->>'_type') = 'customer'
        AND (data->>'phoneNumber') = $1
      LIMIT 1
    `,
      [phoneNumber],
    )

    return results[0]
  }

  // Find or create customer by phone
  async findOrCreate(phoneNumber: string, name?: string): Promise<Customer> {
    const existing = await this.findByPhone(phoneNumber)
    if (existing) {
      return existing
    }

    const customer = new Customer({
      _type: 'customer',
      phoneNumber,
      name,
    })

    await this.create(customer)
    return customer
  }

  // Update default address
  async updateAddress(customerId: string, address: string): Promise<Customer> {
    const customer = await this.findById(customerId)
    if (!customer) {
      throw new NotFoundError('Customer', customerId)
    }

    customer.updateDefaultAddress(address)
    await this.update(customer)
    return customer
  }

  // Search customers
  async search(query: string): Promise<Customer[]> {
    return this.query(
      `
      SELECT * FROM ${this.table}
      WHERE (data->>'_type') = 'customer'
        AND (
          (data->>'phoneNumber') ILIKE $1
          OR (data->>'name') ILIKE $1
        )
      ORDER BY (data->>'name') ASC
    `,
      [`%${query}%`],
    )
  }
}
