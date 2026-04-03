import test from 'node:test'
import assert from 'node:assert/strict'
import { BoldWebhookService } from './BoldWebhookService.ts'
import { BOLD_WEBHOOK_OUTCOME } from '../domain/BoldTypes.ts'
import { ValidationError, UnauthorizedError } from '../../shared/errors.ts'

test('BoldWebhookService processes approved webhooks', async () => {
  let called = 0
  const service = new BoldWebhookService(
    {
      verifyWebhookSignature: () => true,
    },
    {
      markOrderAsPaid: async (paymentId: string) => {
        called += 1
        assert.equal(paymentId, 'PAY_1')
        return { id: 'order-1', status: 'paid' }
      },
    },
  )

  const result = await service.handle({
    rawBody: '{"payment_id":"PAY_1","status":"APPROVED"}',
    signature: 'signature',
  })

  assert.equal(called, 1)
  assert.equal(result.outcome, BOLD_WEBHOOK_OUTCOME.APPROVED)
  assert.equal(result.processed, true)
  assert.equal(result.orderId, 'order-1')
})

test('BoldWebhookService rejects invalid signatures', async () => {
  const service = new BoldWebhookService(
    {
      verifyWebhookSignature: () => false,
    },
    {
      markOrderAsPaid: async () => {
        throw new Error('should not be called')
      },
    },
  )

  await assert.rejects(
    () =>
      service.handle({
        rawBody: '{"payment_id":"PAY_1","status":"APPROVED"}',
        signature: 'bad',
      }),
    UnauthorizedError,
  )
})

test('BoldWebhookService ignores non-final statuses', async () => {
  let called = 0
  const service = new BoldWebhookService(
    {
      verifyWebhookSignature: () => true,
    },
    {
      markOrderAsPaid: async () => {
        called += 1
        return { id: 'order-1', status: 'paid' }
      },
    },
  )

  const result = await service.handle({
    rawBody: '{"payment_id":"PAY_1","status":"PENDING"}',
    signature: 'signature',
  })

  assert.equal(called, 0)
  assert.equal(result.outcome, BOLD_WEBHOOK_OUTCOME.PENDING)
  assert.equal(result.processed, false)
})

test('BoldWebhookService rejects malformed payloads', async () => {
  const service = new BoldWebhookService(
    {
      verifyWebhookSignature: () => true,
    },
    {
      markOrderAsPaid: async () => {
        throw new Error('should not be called')
      },
    },
  )

  await assert.rejects(
    () =>
      service.handle({
        rawBody: '{"payment_id":"PAY_1"}',
        signature: 'signature',
      }),
    ValidationError,
  )
})
