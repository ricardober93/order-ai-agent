import test from 'node:test'
import assert from 'node:assert/strict'
import { BotControlService } from './BotControlService.ts'
import { BotControlConfig } from '../entities/BotControlConfig.ts'
import type { BotControlRepositoryPort } from '../repositories/BotControlRepository.ts'

function buildRepo(initial?: BotControlConfig): BotControlRepositoryPort {
  let current = initial
  return {
    findCurrent: async () => current,
    saveCurrent: async (config) => {
      current = config
    },
  }
}

test('BotControlService: default enabled when no config exists', async () => {
  const service = new BotControlService(buildRepo())
  const status = await service.getStatus()
  assert.equal(status.enabled, true)
  assert.equal(await service.isEnabled(), true)
})

test('BotControlService: enable persists updatedBy and updatedAt', async () => {
  const repo = buildRepo()
  const service = new BotControlService(repo)
  const result = await service.enable('+573001112233')

  assert.equal(result.enabled, true)
  assert.equal(result.updatedBy, '+573001112233')
  assert.ok(result.updatedAt)

  const current = await repo.findCurrent()
  assert.equal(current?.enabled, true)
  assert.equal(current?.updatedBy, '+573001112233')
})

test('BotControlService: disable persists updatedBy and updatedAt', async () => {
  const repo = buildRepo()
  const service = new BotControlService(repo)
  const result = await service.disable('+573001112233')

  assert.equal(result.enabled, false)
  assert.equal(result.updatedBy, '+573001112233')
  assert.ok(result.updatedAt)

  const current = await repo.findCurrent()
  assert.equal(current?.enabled, false)
})

test('BotControlService: toggle from existing config preserves id', async () => {
  const existing = new BotControlConfig({
    _type: 'bot_control',
    key: 'current',
    enabled: true,
    id: 'existing-id',
    createdAt: Date.now(),
  })
  const repo = buildRepo(existing)
  const service = new BotControlService(repo)

  await service.disable('+573001112233')
  const current = await repo.findCurrent()

  assert.equal(current?.enabled, false)
  assert.ok(current?.updatedAt)
})
