import test from 'node:test'
import assert from 'node:assert/strict'
import { BusinessHoursGuard } from './BusinessHoursGuard.ts'
import { BusinessHoursError } from '../../shared/errors.ts'

test('BusinessHoursGuard: formats closed message with next open time', () => {
  const guard = new BusinessHoursGuard({
    assertBusinessOpen: async () => {},
    getNextOpenTime: async () => undefined,
    isOpen: async () => true,
    getCurrentSchedule: async () => undefined,
  } as never)

  const message = guard.formatClosedMessage(
    new BusinessHoursError('Business is currently closed', new Date('2026-04-07T13:00:00.000Z')),
  )

  assert.match(message, /cerrados/i)
  assert.match(message, /2026/i)
})
