import test from 'node:test'
import assert from 'node:assert/strict'
import { BusinessHoursError } from '../../shared/errors.ts'
import { Schedule } from '../entities/Schedule.ts'
import { ScheduleService } from './ScheduleService.ts'

function buildSchedule() {
  return new Schedule({
    _type: 'business_hours',
    key: 'current',
    timezone: 'America/Bogota',
    enabled: true,
    weeklyHours: {
      monday: [{ open: '08:00', close: '12:00' }],
    },
  })
}

function buildService(schedule?: Schedule) {
  const repo = {
    findCurrent: async () => schedule,
    saveCurrent: async () => {},
  }

  return new ScheduleService(repo)
}

test('ScheduleService: missing schedule keeps sales open by default', async () => {
  const service = buildService(undefined)
  assert.equal(await service.isOpen(new Date()), true)
  assert.equal(await service.getNextOpenTime(new Date()), undefined)
  await assert.doesNotReject(() => service.assertBusinessOpen(new Date()))
})

test('ScheduleService: closed schedule rejects with business hours error', async () => {
  const service = buildService(buildSchedule())

  await assert.rejects(
    () => service.assertBusinessOpen(new Date('2026-04-06T17:30:00.000Z')),
    BusinessHoursError,
  )
})

test('ScheduleService: seedDefaultSchedule writes default when missing', async () => {
  let saved = 0
  const repo = {
    findCurrent: async () => undefined,
    saveCurrent: async () => {
      saved += 1
    },
  }

  const service = new ScheduleService(repo)
  await service.seedDefaultSchedule()
  assert.equal(saved, 1)
})
