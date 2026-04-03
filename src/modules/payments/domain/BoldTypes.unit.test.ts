import test from 'node:test'
import assert from 'node:assert/strict'
import {
  BOLD_AMOUNT_TYPE,
  BOLD_PAYMENT_METHOD,
  BOLD_WEBHOOK_OUTCOME,
  classifyBoldWebhookStatus,
  isBoldWebhookPayload,
  parseBoldWebhookPayload,
} from './BoldTypes.ts'

test('Bold types expose the expected payment enums', () => {
  assert.equal(BOLD_AMOUNT_TYPE.OPEN, 'OPEN')
  assert.equal(BOLD_AMOUNT_TYPE.CLOSE, 'CLOSE')
  assert.equal(BOLD_PAYMENT_METHOD.CREDIT_CARD, 'CREDIT_CARD')
  assert.equal(BOLD_PAYMENT_METHOD.PSE, 'PSE')
  assert.equal(BOLD_PAYMENT_METHOD.BOTON_BANCOLOMBIA, 'BOTON_BANCOLOMBIA')
  assert.equal(BOLD_PAYMENT_METHOD.NEQUI, 'NEQUI')
  assert.equal(BOLD_PAYMENT_METHOD.PAY_BY_LINK, 'PAY_BY_LINK')
})

test('Bold webhook helpers classify payment statuses', () => {
  assert.equal(classifyBoldWebhookStatus('APPROVED'), BOLD_WEBHOOK_OUTCOME.APPROVED)
  assert.equal(classifyBoldWebhookStatus('pending'), BOLD_WEBHOOK_OUTCOME.PENDING)
  assert.equal(classifyBoldWebhookStatus('rejected'), BOLD_WEBHOOK_OUTCOME.FAILED)
  assert.equal(classifyBoldWebhookStatus('unknown-status'), BOLD_WEBHOOK_OUTCOME.IGNORED)
})

test('Bold webhook helpers validate payload shape', () => {
  const payload = parseBoldWebhookPayload('{"payment_id":"PAY_1","status":"APPROVED"}')
  assert.equal(payload.payment_id, 'PAY_1')
  assert.equal(payload.status, 'APPROVED')
  assert.equal(isBoldWebhookPayload(payload), true)
  assert.equal(isBoldWebhookPayload({ status: 'APPROVED' }), false)
  assert.throws(() => parseBoldWebhookPayload('{"status":"APPROVED"}'))
})
