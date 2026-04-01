// Product Repository - Wabot Pattern
// Extends PgCrudRepository with @singleton() decorator

import { singleton } from '@wabot-dev/framework'
import { PgCrudRepository } from '@wabot-dev/framework'
import { Product } from '../domain/Product.ts'
import { Pool } from 'pg'

@singleton()
export class ProductRepository extends PgCrudRepository<Product> {
  constructor(pool: Pool, schema: string = 'order_bot_catalog') {
    super(pool, {
      schema,
      table: 'data',
      constructor: Product,
    })
  }

  async findById(id: string): Promise<Product | undefined> {
    const item = await this.find(id)
    return item ?? undefined
  }

  // Custom queries using JSONB operators
  async findAvailable(): Promise<Product[]> {
    return this.query(
      `
      SELECT * FROM ${this.table}
      WHERE (data->>'_type') = 'product'
        AND (data->>'isAvailable')::boolean = true
      ORDER BY (data->>'name') ASC
    `,
      [],
    )
  }

  async findByCategory(categoryId: string): Promise<Product[]> {
    return this.query(
      `
      SELECT * FROM ${this.table}
      WHERE (data->>'_type') = 'product'
        AND (data->>'categoryId') = $1
        AND (data->>'isAvailable')::boolean = true
      ORDER BY (data->>'name') ASC
    `,
      [categoryId],
    )
  }

  async findAllProducts(): Promise<Product[]> {
    return this.query(
      `
      SELECT * FROM ${this.table}
      WHERE (data->>'_type') = 'product'
      ORDER BY (data->>'name') ASC
    `,
      [],
    )
  }

  async findByName(name: string): Promise<Product[]> {
    return this.query(
      `
      SELECT * FROM ${this.table}
      WHERE (data->>'_type') = 'product'
        AND (data->>'name') ILIKE $1
      ORDER BY (data->>'name') ASC
    `,
      [`%${name}%`],
    )
  }

  async findFeatured(limit: number = 5): Promise<Product[]> {
    return this.query(
      `
      SELECT * FROM ${this.table}
      WHERE (data->>'_type') = 'product'
        AND (data->>'isAvailable')::boolean = true
      ORDER BY created_at DESC
      LIMIT $1
    `,
      [limit],
    )
  }

  async search(query: string): Promise<Product[]> {
    return this.query(
      `
      SELECT * FROM ${this.table}
      WHERE (data->>'_type') = 'product'
        AND (
          (data->>'name') ILIKE $1
          OR (data->>'description') ILIKE $1
        )
        AND (data->>'isAvailable')::boolean = true
      ORDER BY (data->>'name') ASC
    `,
      [`%${query}%`],
    )
  }

  // Price range queries
  async findByPriceRange(min: number, max: number): Promise<Product[]> {
    return this.query(
      `
      SELECT * FROM ${this.table}
      WHERE (data->>'_type') = 'product'
        AND (data->>'basePrice')::numeric BETWEEN $1 AND $2
        AND (data->>'isAvailable')::boolean = true
      ORDER BY (data->>'basePrice')::numeric ASC
    `,
      [min, max],
    )
  }
}
