import test from 'node:test'
import assert from 'node:assert/strict'
import { Readable } from 'node:stream'
import type { IncomingMessage } from 'node:http'
import { CustomError } from '@wabot-dev/framework'
import { BoldWebhookController } from './BoldWebhookController.ts'
import type { BoldWebhookRequest } from '../modules/payments/application/BoldWebhookService.ts'

function buildRequest(
  body: string,
  headers: Record<string, string> = { 'x-bold-signature': 'sig-123' },
): IncomingMessage {
  const request = Readable.from([body]) as IncomingMessage
  request.headers = headers
  return request
}

test('BoldWebhookController forwards raw body and signature to the service', async () => {
  let received: BoldWebhookRequest | undefined
  const controller = new BoldWebhookController({
    handle: async (request: BoldWebhookRequest) => {
      received = request
      return { paymentId: 'PAY_1', outcome: 'approved', processed: true }
    },
  } as never)

  const result = await controller.receive(buildRequest('{"payment_id":"PAY_1","status":"APPROVED"}'))

  assert.deepEqual(received, {
    rawBody: '{"payment_id":"PAY_1","status":"APPROVED"}',
    signature: 'sig-123',
  })
  assert.equal(result.processed, true)
})

test('BoldWebhookController rejects requests without signature headers', async () => {
  const controller = new BoldWebhookController({
    handle: async () => {
      throw new Error('should not be called')
    },
  } as never)

  await assert.rejects(
    () => controller.receive(buildRequest('{"payment_id":"PAY_1","status":"APPROVED"}', {})),
    (error: unknown) => error instanceof CustomError && error.httpCode === 400,
  )
})
