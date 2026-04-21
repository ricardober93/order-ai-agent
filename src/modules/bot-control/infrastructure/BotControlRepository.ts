import { singleton, PgCrudRepository } from '@wabot-dev/framework'
import { Pool } from 'pg'
import { BotControlConfig } from '../domain/BotControlConfig.ts'

export interface BotControlRepositoryPort {
  findCurrent(): Promise<BotControlConfig | undefined>
  saveCurrent(config: BotControlConfig): Promise<void>
}

@singleton()
export class BotControlRepository
  extends PgCrudRepository<BotControlConfig>
  implements BotControlRepositoryPort
{
  constructor(pool: Pool, schema: string = 'order_bot_control') {
    super(pool, {
      schema,
      table: 'data',
      constructor: BotControlConfig,
    })
  }

  async findCurrent(): Promise<BotControlConfig | undefined> {
    const results = await this.query(
      `
      SELECT * FROM ${this.table}
      WHERE (data->>'_type') = 'bot_control'
        AND (data->>'key') = 'current'
      ORDER BY created_at DESC
      LIMIT 1
    `,
      [],
    )

    return results[0]
  }

  async saveCurrent(config: BotControlConfig): Promise<void> {
    config.validate()

    const current = await this.findCurrent()
    const payload = config.toData()

    if (current) {
      const updated = new BotControlConfig({
        ...payload,
        id: current.id,
        createdAt: current.createdAt.getTime(),
      })
      await this.update(updated)
      return
    }

    await this.create(new BotControlConfig(payload))
  }
}
