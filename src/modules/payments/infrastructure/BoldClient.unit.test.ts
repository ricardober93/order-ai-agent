import test from 'node:test'
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import { BoldClient } from './BoldClient.ts'
import { BOLD_AMOUNT_TYPE, BOLD_PAYMENT_METHOD } from '../domain/BoldTypes.ts'

test('BoldClient creates payment links with Bold auth headers and payload shape', async () => {
  const calls: Array<{ url: string; init?: BoldRequestInit }> = []

  const client = new BoldClient({
    apiKey: 'api-key-123',
    transport: async (url, init) => {
      calls.push({ url, init })
      return {
        ok: true,
        status: 200,
        json: async () => ({
          payload: {
            payment_link: 'LNK_123',
            url: 'https://checkout.bold.co/LNK_123',
          },
          errors: [],
        }),
        text: async () => '',
      }
    },
  })

  const result = await client.createPaymentLink({
    amount_type: BOLD_AMOUNT_TYPE.CLOSE,
    amount: 10000,
    description: 'Pedido pan',
    callback_url: 'https://example.com/return',
    payment_methods: [BOLD_PAYMENT_METHOD.NEQUI],
  })

  assert.equal(result.payment_link, 'LNK_123')
  assert.equal(calls.length, 1)
  assert.equal(calls[0].url, 'https://integrations.api.bold.co/online/link/v1')
  assert.equal(calls[0].init?.method, 'POST')
  assert.equal(calls[0].init?.headers?.Authorization, 'x-api-key api-key-123')

  const body = JSON.parse(calls[0].init?.body ?? '{}') as Record<string, unknown>
  assert.equal(body.amount_type, 'CLOSE')
  assert.equal(body.amount, 10000)
  assert.equal(body.description, 'Pedido pan')
  assert.equal(body.callback_url, 'https://example.com/return')
  assert.deepEqual(body.payment_methods, ['NEQUI'])
})

test('BoldClient reads payment links and payment methods from Bold endpoints', async () => {
  const urls: string[] = []

  const client = new BoldClient({
    apiKey: 'api-key-123',
    transport: async (url) => {
      urls.push(url)
      if (url.endsWith('/payment_methods')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({ payload: { payment_methods: ['PSE', 'NEQUI'] }, errors: [] }),
          text: async () => '',
        }
      }

      return {
        ok: true,
        status: 200,
        json: async () => ({
          payload: {
            api_version: 1,
            id: 'LNK_123',
            total: 10000,
            subtotal: 10000,
            tip_amount: 0,
            taxes: [],
            status: 'ACTIVE',
            expiration_date: null,
            creation_date: 1719242727607215713,
            description: 'Pedido pan',
            payment_method: 'PSE',
            transaction_id: null,
            amount_type: 'CLOSE',
            is_sandbox: true,
          },
          errors: [],
        }),
        text: async () => '',
      }
    },
  })

  const methods = await client.listPaymentMethods()
  const link = await client.getPaymentLink('LNK_123')

  assert.deepEqual(methods.payment_methods, ['PSE', 'NEQUI'])
  assert.equal(link.id, 'LNK_123')
  assert.equal(urls[0], 'https://integrations.api.bold.co/online/link/v1/payment_methods')
  assert.equal(urls[1], 'https://integrations.api.bold.co/online/link/v1/LNK_123')
})

test('BoldClient verifies webhook signatures using Bold secret format', () => {
  const client = new BoldClient({
    apiKey: 'api-key-123',
    secretKey: 'secret-abc',
  })

  const rawBody = '{"payment_id":"PAY_1","status":"APPROVED"}'
  const signature = crypto
    .createHmac('sha256', 'secret-abc')
    .update(Buffer.from(rawBody, 'utf8').toString('base64'))
    .digest('hex')

  assert.equal(client.verifyWebhookSignature(rawBody, signature), true)
  assert.equal(client.verifyWebhookSignature(rawBody, 'bad-signature'), false)
})

type BoldRequestInit = {
  method?: string
  headers?: Record<string, string>
  body?: string
}
