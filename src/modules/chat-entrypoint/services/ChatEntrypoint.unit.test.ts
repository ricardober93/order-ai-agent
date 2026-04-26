import test from 'node:test'
import assert from 'node:assert/strict'
import { ChatEntrypoint } from '../services/ChatEntrypoint.ts'
import { BotDisabledError } from '../../bot-control/guards/BotControlGuard.ts'
import { BusinessHoursError } from '../../shared/errors.ts'
import type { ChatBot, IReceivedMessage } from '@wabot-dev/framework'

function buildEntrypoint(overrides: {
  botControlEnabled?: boolean
  adminReply?: string | null
  businessOpen?: boolean
} = {}) {
  const {
    botControlEnabled = true,
    adminReply = null,
    businessOpen = true,
  } = overrides

  const state = {
    replies: [] as string[],
    llmCalled: false,
    customerResolved: false,
  }

  const context = {
    message: { text: 'Hola', senderId: '+573009999999' },
    reply: async ({ text }: { text: string }) => {
      state.replies.push(text)
    },
  } as unknown as IReceivedMessage

  const bot = {
    sendMessage: async (_msg: any, cb: any) => {
      state.llmCalled = true
      await cb({ text: 'LLM reply' })
    },
  } as unknown as ChatBot

  const adminService = {
    handle: async () => adminReply,
  } as never

  const botControlGuard = {
    assertEnabled: async () => {
      if (!botControlEnabled) {
        throw new BotDisabledError()
      }
    },
  } as never

  const customerService = {
    resolveOrCreateFromSender: async () => {
      state.customerResolved = true
    },
  } as never

  const businessError = businessOpen
    ? undefined
    : new BusinessHoursError('Business is currently closed', new Date(Date.now() + 3600000))

  const businessHoursGuard = {
    assertCanSell: async () => {
      if (businessError) throw businessError
    },
    formatClosedMessage: () => 'En este momento estamos cerrados.',
  } as never

  const productService = {
    listProducts: async () => [],
  } as never

  const paymentService = {
    getPaymentByOrderId: async () => null,
    attachScreenshot: async () => {},
  } as never

  const notificationService = {
    notifyPaymentScreenshotReceived: async () => {},
  } as never

  const orderService = {
    listOrders: async () => [],
  } as never

  const cartService = {
    addToCart: async () => ({ items: [], total: 0 }),
  } as never

  const entrypoint = new ChatEntrypoint(
    adminService,
    botControlGuard,
    customerService,
    businessHoursGuard,
    productService,
    paymentService,
    notificationService,
    orderService,
    cartService,
  )

  return { entrypoint, context, bot, state, businessError }
}

test('ChatEntrypoint: admin commands bypass all guards', async () => {
  const { entrypoint, context, bot, state, businessError } =
    buildEntrypoint({
      adminReply: 'Admin mock reply',
      botControlEnabled: false,
      businessOpen: false,
    })

  await entrypoint.handle(context, bot)

  assert.equal(state.replies.length, 1)
  assert.equal(state.replies[0], 'Admin mock reply')
  assert.equal(state.llmCalled, false)
  assert.equal(state.customerResolved, false)
})

test('ChatEntrypoint: silence when bot is disabled', async () => {
  const { entrypoint, context, bot, state } =
    buildEntrypoint({
      botControlEnabled: false,
    })

  await entrypoint.handle(context, bot)

  assert.equal(state.replies.length, 0)
  assert.equal(state.llmCalled, false)
  assert.equal(state.customerResolved, false)
})

test('ChatEntrypoint: business hours closed message', async () => {
  const { entrypoint, context, bot, state } =
    buildEntrypoint({
      businessOpen: false,
    })

  await entrypoint.handle(context, bot)

  assert.equal(state.replies.length, 1)
  assert.ok(state.replies[0].includes('cerrados'))
  assert.equal(state.llmCalled, false)
  assert.equal(state.customerResolved, true)
})

test('ChatEntrypoint: normal flow reaches LLM', async () => {
  const { entrypoint, context, bot, state } =
    buildEntrypoint()

  await entrypoint.handle(context, bot)

  assert.equal(state.replies.length, 1)
  assert.equal(state.replies[0], 'LLM reply')
  assert.equal(state.llmCalled, true)
  assert.equal(state.customerResolved, true)
})

test('ChatEntrypoint: uses fallback when LLM returns null', async () => {
  const context = {
    message: { text: 'Hola', senderId: '+573009999999' },
    reply: async ({ text }: { text: string }) => {},
  } as unknown as IReceivedMessage

  const bot = {
    sendMessage: async (_msg: any, cb: any) => {
      await cb(null)
    },
  } as unknown as ChatBot

  const entrypoint = new ChatEntrypoint(
    { handle: async () => null } as never,
    { assertEnabled: async () => {} } as never,
    { resolveOrCreateFromSender: async () => {} } as never,
    { assertCanSell: async () => {}, formatClosedMessage: () => '' } as never,
    { listProducts: async () => [] } as never,
    { getPaymentByOrderId: async () => null, attachScreenshot: async () => {} } as never,
    { notifyPaymentScreenshotReceived: async () => {} } as never,
    { listOrders: async () => [] } as never,
    { addToCart: async () => ({ items: [], total: 0 }) } as never,
  )

  const replies: string[] = []
  const contextWithTracking = {
    ...context,
    reply: async ({ text }: { text: string }) => {
      replies.push(text)
    },
  } as unknown as IReceivedMessage

  await entrypoint.handle(contextWithTracking, bot)

  assert.equal(replies.length, 1)
  assert.ok(replies[0].includes('Te ayudo a ver productos'))
})
