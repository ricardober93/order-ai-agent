import test from 'node:test'
import assert from 'node:assert/strict'
import { requireWhatsAppBootstrap, resolveBotChannel, resolveControllers } from './bootstrap.ts'

test('resolveBotChannel defaults to cmd', () => {
  assert.equal(resolveBotChannel({ BOT_CHANNEL: undefined }), 'cmd')
})

test('resolveBotChannel detects whatsapp', () => {
  assert.equal(resolveBotChannel({ BOT_CHANNEL: 'whatsapp' }), 'whatsapp')
})

test('requireWhatsAppBootstrap fails fast when business number is missing', () => {
  assert.throws(
    () => requireWhatsAppBootstrap({ WHATSAPP_BUSINESS_NUMBER: '' }),
    /requires WHATSAPP_BUSINESS_NUMBER/,
  )
})

test('resolveControllers keeps cmd path unchanged', async () => {
  const controllers = await resolveControllers('cmd')
  assert.equal(controllers[0].name, 'MyChatController')
})

test('resolveControllers loads whatsapp controller only when bootstrap config exists', async () => {
  const original = process.env.WHATSAPP_BUSINESS_NUMBER
  process.env.WHATSAPP_BUSINESS_NUMBER = '+573101112233'

  try {
    const controllers = await resolveControllers('whatsapp')
    assert.equal(controllers[0].name, 'MyWhatsappChatController')
  } finally {
    if (original === undefined) {
      delete process.env.WHATSAPP_BUSINESS_NUMBER
    } else {
      process.env.WHATSAPP_BUSINESS_NUMBER = original
    }
  }
})
