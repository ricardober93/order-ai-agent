import test from 'node:test'
import assert from 'node:assert/strict'
import { ScheduleRepository } from '../../../src/modules/scheduling/infrastructure/ScheduleRepository.ts'
import { Schedule } from '../../../src/modules/scheduling/domain/Schedule.ts'
import { setupNeonTestContext, teardownNeonTestContext } from '../helpers/neonTestDb.ts'

const hasNeon = Boolean(process.env.NEON_TEST_DATABASE_URL)

function buildSchedule(overrides: Record<string, unknown> = {}) {
  return new Schedule({
    _type: 'business_hours',
    key: 'current',
    timezone: 'America/Bogota',
    enabled: true,
    weeklyHours: {
      monday: [{ open: '08:00', close: '12:00' }],
      friday: [{ open: '13:00', close: '18:00' }],
    },
    ...overrides,
  })
}

test(
  'ScheduleRepository: save and load current schedule in Neon',
  { skip: !hasNeon },
  async () => {
    const ctx = await setupNeonTestContext()
    const repo = new ScheduleRepository(ctx.pool, ctx.schemas.scheduling)

    try {
      const schedule = buildSchedule()
      await repo.saveCurrent(schedule)

      const loaded = await repo.findCurrent()
      assert.ok(loaded)
      assert.equal(loaded?.timezone, 'America/Bogota')
      assert.equal(loaded?.weeklyHours.monday?.[0].open, '08:00')

      const updated = buildSchedule({
        weeklyHours: {
          monday: [{ open: '09:00', close: '17:00' }],
        },
      })
      await repo.saveCurrent(updated)

      const reread = await repo.findCurrent()
      assert.equal(reread?.weeklyHours.monday?.[0].open, '09:00')
      assert.equal(reread?.weeklyHours.friday, undefined)
    } finally {
      await teardownNeonTestContext(ctx)
    }
  },
)
