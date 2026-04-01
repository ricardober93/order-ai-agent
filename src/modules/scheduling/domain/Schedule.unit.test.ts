import test from 'node:test'
import assert from 'node:assert/strict'
import { Schedule } from './Schedule.ts'
import { ValidationError } from '../../shared/errors.ts'

function buildSchedule() {
  return new Schedule({
    _type: 'business_hours',
    key: 'current',
    timezone: 'America/Bogota',
    enabled: true,
    weeklyHours: {
      monday: [
        { open: '08:00', close: '12:00' },
        { open: '13:00', close: '18:00' },
      ],
      tuesday: [{ open: '08:00', close: '18:00' }],
    },
  })
}

test('Schedule: validates timezone and window structure', () => {
  const schedule = buildSchedule()
  assert.doesNotThrow(() => schedule.validate())

  const invalidTimezone = new Schedule({
    _type: 'business_hours',
    key: 'current',
    timezone: 'Mars/Olympus',
    enabled: true,
    weeklyHours: {},
  })
  assert.throws(() => invalidTimezone.validate(), ValidationError)
})

test('Schedule: detects overlapping windows and inverted hours', () => {
  const overlap = new Schedule({
    _type: 'business_hours',
    key: 'current',
    timezone: 'America/Bogota',
    enabled: true,
    weeklyHours: {
      monday: [
        { open: '08:00', close: '12:00' },
        { open: '11:30', close: '14:00' },
      ],
    },
  })
  assert.throws(() => overlap.validate(), ValidationError)

  const inverted = new Schedule({
    _type: 'business_hours',
    key: 'current',
    timezone: 'America/Bogota',
    enabled: true,
    weeklyHours: {
      monday: [{ open: '18:00', close: '08:00' }],
    },
  })
  assert.throws(() => inverted.validate(), ValidationError)
})

test('Schedule: open and closed evaluation respects timezone windows', () => {
  const schedule = buildSchedule()

  assert.equal(schedule.isOpenAt(new Date('2026-04-06T14:00:00.000Z')), true)
  assert.equal(schedule.isOpenAt(new Date('2026-04-06T17:30:00.000Z')), false)
  assert.equal(schedule.isOpenAt(new Date('2026-04-06T18:30:00.000Z')), true)
})

test('Schedule: next open time moves to the next valid window', () => {
  const schedule = buildSchedule()

  const sameDay = schedule.getNextOpenTime(new Date('2026-04-06T17:30:00.000Z'))
  assert.equal(sameDay?.toISOString(), '2026-04-06T18:00:00.000Z')

  const nextDay = schedule.getNextOpenTime(new Date('2026-04-06T23:30:00.000Z'))
  assert.equal(nextDay?.toISOString(), '2026-04-07T13:00:00.000Z')
})
