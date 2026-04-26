import { singleton, PgCrudRepository } from '@wabot-dev/framework'
import { Pool } from 'pg'
import { Schedule } from '../entities/Schedule.ts'

export interface ScheduleRepositoryPort {
  findCurrent(): Promise<Schedule | undefined>
  saveCurrent(schedule: Schedule): Promise<void>
}

@singleton()
export class ScheduleRepository
  extends PgCrudRepository<Schedule>
  implements ScheduleRepositoryPort
{
  constructor(pool: Pool) {
    super(pool, {
      table: 'schedules',
      constructor: Schedule,
    })
  }

  async findCurrent(): Promise<Schedule | undefined> {
    const results = await this.query(
      `
      SELECT * FROM ${this.table}
      WHERE (data->>'_type') = 'business_hours'
        AND (data->>'key') = 'current'
      ORDER BY created_at DESC
      LIMIT 1
    `,
      [],
    )

    return results[0]
  }

  async saveCurrent(schedule: Schedule): Promise<void> {
    schedule.validate()

    const current = await this.findCurrent()
    const payload = schedule.toData()

    if (current) {
      const updated = new Schedule({
        ...payload,
        id: current.id,
        createdAt: current.createdAt.getTime(),
      })
      await this.update(updated)
      return
    }

    await this.create(new Schedule(payload))
  }
}
