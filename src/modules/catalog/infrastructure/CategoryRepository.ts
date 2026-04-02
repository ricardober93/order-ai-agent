// Category Repository - Wabot Pattern
// Extends PgCrudRepository with @singleton() decorator

import { singleton } from '@wabot-dev/framework'
import { PgCrudRepository } from '@wabot-dev/framework'
import { Category } from '../domain/Category.ts'
import { Pool } from 'pg'

@singleton()
export class CategoryRepository extends PgCrudRepository<Category> {
  constructor(pool: Pool, schema: string = 'order_bot_catalog') {
    super(pool, {
      schema,
      table: 'data',
      constructor: Category,
    })
  }

  async findById(id: string): Promise<Category | undefined> {
    const item = await this.find(id)
    return item ?? undefined
  }

  // Custom queries using JSONB operators
  async findActive(): Promise<Category[]> {
    return this.query(
      `
      SELECT * FROM ${this.table}
      WHERE (data->>'_type') = 'category'
        AND (data->>'isActive')::boolean = true
      ORDER BY (data->>'sortOrder')::int ASC
    `,
      [],
    )
  }

  async findByName(name: string): Promise<Category | undefined> {
    const results = await this.query(
      `
      SELECT * FROM ${this.table}
      WHERE (data->>'_type') = 'category'
        AND (data->>'name') ILIKE $1
      LIMIT 1
    `,
      [`%${name}%`],
    )

    return results[0]
  }
}
