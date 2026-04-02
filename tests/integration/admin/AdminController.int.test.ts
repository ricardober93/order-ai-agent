import test from 'node:test'
import assert from 'node:assert/strict'
import { MyChatController } from '../../../src/controllers/MyChatController.ts'
import { ProdWhatsAppController } from '../../../src/controllers/ProdWhatsAppController.ts'
import { BusinessHoursError } from '../../../src/modules/shared/errors.ts'

function buildContext(message: string) {
  const replies: Array<{ text: string }> = []
  return {
    replies,
    context: {
      message: {
        text: message,
        senderId: '+573001112233',
      },
      reply: async (payload: { text: string }) => {
        replies.push(payload)
      },
    },
  }
}

function buildDeps() {
  let guardCalls = 0
  let botCalls = 0
  let customerCalls = 0
  const adminCommandService = {
    handle: async (text?: string) => (text?.startsWith('@admin') ? 'admin-ok' : null),
  }
  const customerService = {
    resolveOrCreateFromSender: async () => {
      customerCalls += 1
    },
  }
  const businessHoursGuard = {
    assertCanSell: async () => {
      guardCalls += 1
    },
    formatClosedMessage: (error: BusinessHoursError) => `cerrado:${error.nextOpenTime?.toISOString()}`,
  }
  const myBot = {
    sendMessage: async (_message: string, callback: (replyMessage?: { text: string }) => Promise<void>) => {
      botCalls += 1
      await callback({ text: 'bot-ok' })
    },
  }
  return {
    adminCommandService,
    customerService,
    businessHoursGuard,
    myBot,
    get guardCalls() {
      return guardCalls
    },
    get botCalls() {
      return botCalls
    },
    get customerCalls() {
      return customerCalls
    },
  }
}

test('Chat controllers: admin commands bypass sales flow and business hours checks', async () => {
  const deps = buildDeps()
  const { adminCommandService, customerService, businessHoursGuard, myBot } = deps

  const chatController = new MyChatController(
    myBot as never,
    adminCommandService as never,
    customerService as never,
    businessHoursGuard as never,
  )
  const whatsappController = new ProdWhatsAppController(
    myBot as never,
    adminCommandService as never,
    customerService as never,
    businessHoursGuard as never,
  )

  const adminChat = buildContext('@admin help')
  await chatController.onMessage(adminChat.context)
  assert.deepEqual(adminChat.replies, [{ text: 'admin-ok' }])

  const adminWhatsapp = buildContext('@admin products')
  await whatsappController.onMessage(adminWhatsapp.context)
  assert.deepEqual(adminWhatsapp.replies, [{ text: 'admin-ok' }])
  assert.equal(deps.guardCalls, 0)
  assert.equal(deps.botCalls, 0)
  assert.equal(deps.customerCalls, 0)
})

test('Chat controllers: normal messages continue through business-hours guarded sales flow', async () => {
  let guardCalls = 0
  let botCalls = 0
  const adminCommandService = {
    handle: async () => null,
  }
  const customerService = {
    resolveOrCreateFromSender: async () => {},
  }
  const businessHoursGuard = {
    assertCanSell: async () => {
      guardCalls += 1
    },
    formatClosedMessage: (error: BusinessHoursError) => `cerrado:${error.nextOpenTime?.toISOString()}`,
  }
  const myBot = {
    sendMessage: async (_message: string, callback: (replyMessage?: { text: string }) => Promise<void>) => {
      botCalls += 1
      await callback({ text: 'bot-ok' })
    },
  }

  const controller = new MyChatController(
    myBot as never,
    adminCommandService as never,
    customerService as never,
    businessHoursGuard as never,
  )
  const ctx = buildContext('hola')
  await controller.onMessage(ctx.context)

  assert.equal(guardCalls, 1)
  assert.equal(botCalls, 1)
  assert.deepEqual(ctx.replies, [{ text: 'bot-ok' }])
})
