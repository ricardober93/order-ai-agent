import { randomUUID } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { Pool } from 'pg'

type NeonTestContext = {
  pool: Pool
  runId: string
  schemas: {
    catalog: string
    orders: string
    customers: string
    payments: string
    config: string
    scheduling: string
  }
}

export async function setupNeonTestContext(): Promise<NeonTestContext> {
  const connectionString = process.env.NEON_TEST_DATABASE_URL
  if (!connectionString) {
    throw new Error('NEON_TEST_DATABASE_URL is required for integration tests')
  }

  const pool = new Pool({ connectionString, max: 2 })
  const runId = buildRunId()
  const schemas = {
    catalog: `${runId}_catalog`,
    orders: `${runId}_orders`,
    customers: `${runId}_customers`,
    payments: `${runId}_payments`,
    config: `${runId}_config`,
    scheduling: `${runId}_scheduling`,
  }

  const migrationPath = resolve(process.cwd(), 'migrations/001_wabot_schema.sql')
  const sql = await readFile(migrationPath, 'utf8')
  const schedulingMigrationPath = resolve(process.cwd(), 'migrations/002_scheduling_schema.sql')
  const schedulingSql = await readFile(schedulingMigrationPath, 'utf8')
  const rewritten = `${rewriteMigration(sql, schemas)}\n${rewriteMigration(schedulingSql, schemas)}`

  const client = await pool.connect()
  try {
    await client.query(rewritten)
  } finally {
    client.release()
  }

  return { pool, runId, schemas }
}

export async function teardownNeonTestContext(ctx: NeonTestContext): Promise<void> {
  const client = await ctx.pool.connect()
  try {
    for (const schema of Object.values(ctx.schemas)) {
      await client.query(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`)
    }
  } finally {
    client.release()
    await ctx.pool.end()
  }
}

function buildRunId(): string {
  const sha = (process.env.GITHUB_SHA || 'local').slice(0, 8)
  const run = process.env.GITHUB_RUN_ID || randomUUID().slice(0, 8)
  return `test_${sha}_${run}`.replace(/[^a-zA-Z0-9_]/g, '_').toLowerCase()
}

function rewriteMigration(sql: string, schemas: NeonTestContext['schemas']): string {
  return sql
    .replace(/CREATE EXTENSION IF NOT EXISTS "uuid-ossp";/g, 'CREATE EXTENSION IF NOT EXISTS pgcrypto;')
    .replace(/CREATE EXTENSION IF NOT EXISTS pg_trgm;/g, '')
    .replace(/CREATE INDEX idx_catalog_product_name[\s\S]*?gin_trgm_ops\);/g, '')
    .replace(/id UUID PRIMARY KEY DEFAULT uuid_generate_v4\(\),/g, 'id TEXT PRIMARY KEY,')
    .replace(/id UUID PRIMARY KEY DEFAULT gen_random_uuid\(\),/g, 'id TEXT PRIMARY KEY,')
    .replace(/uuid_generate_v4\(\)/g, 'gen_random_uuid()')
    .replace(/order_bot_catalog/g, schemas.catalog)
    .replace(/order_bot_orders/g, schemas.orders)
    .replace(/order_bot_customers/g, schemas.customers)
    .replace(/order_bot_payments/g, schemas.payments)
    .replace(/order_bot_config/g, schemas.config)
    .replace(/order_bot_scheduling/g, schemas.scheduling)
}
