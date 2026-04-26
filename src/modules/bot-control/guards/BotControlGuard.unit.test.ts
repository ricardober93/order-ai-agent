import test from 'node:test'
import assert from 'node:assert/strict'
import { BotControlGuard, BotDisabledError } from './BotControlGuard.ts'
import type { BotControlService } from '../services/BotControlService.ts'

function buildGuard(enabled: boolean) {
  const service = {
    isEnabled: async () => enabled,
  } as unknown as BotControlService

  return new BotControlGuard(service)
}

test('BotControlGuard: passes when bot is enabled', async () => {
  const guard = buildGuard(true)
  await guard.assertEnabled()
  assert.equal(await guard.isEnabled(), true)
})

test('BotControlGuard: throws BotDisabledError when bot is disabled', async () => {
  const guard = buildGuard(false)
  assert.equal(await guard.isEnabled(), false)
  await assert.rejects(
    async () => guard.assertEnabled(),
    (error: Error) => error instanceof BotDisabledError,
  )
})
