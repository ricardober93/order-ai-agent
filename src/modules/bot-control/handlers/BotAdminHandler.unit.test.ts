import test from 'node:test'
import assert from 'node:assert/strict'
import { BotAdminHandler } from './BotAdminHandler.ts'
import type { BotControlService } from '../services/BotControlService.ts'

function buildHandler(initialEnabled = true) {
  let enabled = initialEnabled
  let lastUpdatedBy: string | undefined

  const service = {
    getStatus: async () => ({
      enabled,
      updatedBy: lastUpdatedBy,
      updatedAt: lastUpdatedBy ? new Date() : undefined,
    }),
    enable: async (senderId: string) => {
      enabled = true
      lastUpdatedBy = senderId
      return { enabled, updatedBy: senderId, updatedAt: new Date() }
    },
    disable: async (senderId: string) => {
      enabled = false
      lastUpdatedBy = senderId
      return { enabled, updatedBy: senderId, updatedAt: new Date() }
    },
  } as unknown as BotControlService

  return { handler: new BotAdminHandler(service), service }
}

test('BotAdminHandler: returns status when no subcommand', async () => {
  const { handler } = buildHandler(true)
  const reply = await handler.handle([], '+573001112233')
  assert.ok(reply.includes('ACTIVO'))
})

test('BotAdminHandler: on enables the bot', async () => {
  const { handler } = buildHandler(false)
  const reply = await handler.handle(['on'], '+573001112233')
  assert.ok(reply.includes('ACTIVADO'))
})

test('BotAdminHandler: off disables the bot', async () => {
  const { handler } = buildHandler(true)
  const reply = await handler.handle(['off'], '+573001112233')
  assert.ok(reply.includes('PAUSADO'))
})

test('BotAdminHandler: unknown subcommand returns help', async () => {
  const { handler } = buildHandler(true)
  const reply = await handler.handle(['reset'], '+573001112233')
  assert.ok(reply.includes('Comando no reconocido'))
})

test('BotAdminHandler: throws when senderId is missing', async () => {
  const { handler } = buildHandler(true)
  await assert.rejects(
    async () => handler.handle(['on'], undefined),
    /No se pudo identificar al administrador/,
  )
})
