import test from 'node:test'
import assert from 'node:assert/strict'
import { ProdWhatsAppController } from './ProdWhatsAppController.ts'
import { BotDisabledError } from '../modules/bot-control'

test('ProdWhatsAppController: admin commands work even when bot is disabled', async () => {
  const replies: string[] = []

  const myBot = {
    sendMessage: async () => {},
  } as never

  const adminCommandService = {
    handle: async () => 'Admin mock reply',
  } as never

  const customerService = {
    resolveOrCreateFromSender: async () => {},
  } as never

  const businessHoursGuard = {
    assertCanSell: async () => {},
    formatClosedMessage: () => 'cerrado',
  } as never

  const botControlGuard = {
    assertEnabled: async () => {
      throw new BotDisabledError()
    },
  } as never

  const controller = new ProdWhatsAppController(
    myBot,
    adminCommandService,
    customerService,
    businessHoursGuard,
    botControlGuard,
  )

  const context = {
    message: { text: '@admin products', senderId: '+573001112233' },
    reply: async ({ text }: { text: string }) => {
      replies.push(text)
    },
  } as never

  await controller.onMessage(context)
  assert.equal(replies.length, 1)
  assert.equal(replies[0], 'Admin mock reply')
})

test('ProdWhatsAppController: regular user gets silence when bot is disabled', async () => {
  const replies: string[] = []
  let botCalled = false

  const myBot = {
    sendMessage: async () => {
      botCalled = true
    },
  } as never

  const adminCommandService = {
    handle: async () => null,
  } as never

  let customerResolved = false
  const customerService = {
    resolveOrCreateFromSender: async () => {
      customerResolved = true
    },
  } as never

  const businessHoursGuard = {
    assertCanSell: async () => {},
  } as never

  const botControlGuard = {
    assertEnabled: async () => {
      throw new BotDisabledError()
    },
  } as never

  const controller = new ProdWhatsAppController(
    myBot,
    adminCommandService,
    customerService,
    businessHoursGuard,
    botControlGuard,
  )

  const context = {
    message: { text: 'Hola', senderId: '+573009999999' },
    reply: async ({ text }: { text: string }) => {
      replies.push(text)
    },
  } as never

  await controller.onMessage(context)
  assert.equal(replies.length, 0)
  assert.equal(botCalled, false)
  assert.equal(customerResolved, false)
})

test('ProdWhatsAppController: regular user flows normally when bot is enabled', async () => {
  const replies: string[] = []
  let botCalled = false
  let customerResolved = false

  const myBot = {
    sendMessage: async (_msg: any, cb: any) => {
      botCalled = true
      await cb({ text: 'Bot reply' })
    },
  } as never

  const adminCommandService = {
    handle: async () => null,
  } as never

  const customerService = {
    resolveOrCreateFromSender: async () => {
      customerResolved = true
    },
  } as never

  const businessHoursGuard = {
    assertCanSell: async () => {},
  } as never

  const botControlGuard = {
    assertEnabled: async () => {},
  } as never

  const controller = new ProdWhatsAppController(
    myBot,
    adminCommandService,
    customerService,
    businessHoursGuard,
    botControlGuard,
  )

  const context = {
    message: { text: 'Hola', senderId: '+573009999999' },
    reply: async ({ text }: { text: string }) => {
      replies.push(text)
    },
  } as never

  await controller.onMessage(context)
  assert.equal(replies.length, 1)
  assert.equal(replies[0], 'Bot reply')
  assert.equal(botCalled, true)
  assert.equal(customerResolved, true)
})
