import test from 'node:test'
import assert from 'node:assert/strict'
import { Readable } from 'node:stream'
import type { IncomingMessage } from 'node:http'
import { ValidationError } from '../../shared/errors.ts'
import { BoldWebhookController } from './BoldWebhookController.ts'
import type { BoldWebhookRequest } from '../services/BoldWebhookService.ts'

function buildRequest(
  body: string,
  headers: Record<string, string> = { 'x-bold-signature': 'sig-123' },
): IncomingMessage {
  const request = Readable.from([body]) as IncomingMessage
  request.headers = headers
  return request
}

test('BoldWebhookController forwards raw body and signature to the service', async () => {
  let receivedRawBody: string | Buffer | undefined
  let receivedSignature: string | undefined
  const controller = new BoldWebhookController({
    processPaymentWebhook: async (rawBody: string | Buffer, signature: string) => {
      receivedRawBody = rawBody
      receivedSignature = signature
      return { id: 'PAY_1', status: 'approved' as const }
    },
  } as never)

  const result = await controller.receiveWebhook(buildRequest('{"payment_id":"PAY_1","status":"APPROVED"}'))

  assert.equal(receivedRawBody, '{"payment_id":"PAY_1","status":"APPROVED"}')
  assert.equal(receivedSignature, 'sig-123')
  assert.equal(result.ok, true)
})

test('BoldWebhookController rejects requests without signature headers', async () => {
  const controller = new BoldWebhookController({
    processPaymentWebhook: async () => {
      throw new Error('should not be called')
    },
  } as never)

  await assert.rejects(
    () => controller.receiveWebhook(buildRequest('{"payment_id":"PAY_1","status":"APPROVED"}', {})),
    (error: unknown) => error instanceof ValidationError,
  )
})
