import test from 'node:test'
import assert from 'node:assert/strict'
import { BoldPaymentLinkService } from './BoldPaymentLinkService.ts'
import { BOLD_AMOUNT_TYPE, type BoldCreatePaymentLinkRequest } from '../domain/BoldTypes.ts'
import { Order } from '../../orders/domain/Order.ts'
import { ORDER_STATUS } from '../../orders/domain/OrderTypes.ts'
import { ValidationError } from '../../shared/errors.ts'

function buildOrder(overrides: Record<string, unknown> = {}) {
  return new Order({
    _type: 'order',
    id: 'order-1',
    createdAt: Date.now(),
    customerId: 'customer-1',
    customerPhone: '+573001234567',
    status: ORDER_STATUS.PENDING_PAYMENT,
    items: [],
    total: 12000,
    deliveryAddress: 'Calle 123',
    deliveryFee: 0,
    ...overrides,
  })
}

test('BoldPaymentLinkService creates and stores a new payment id', async () => {
  const order = buildOrder()
  let updated = 0
  const service = new BoldPaymentLinkService(
    {
      createPaymentLink: async (request: BoldCreatePaymentLinkRequest) => {
        assert.equal(request.callback_url, 'https://example.com/webhooks/bold')
        return { payment_link: 'PAY_1', url: 'https://checkout.bold.co/PAY_1' }
      },
      getPaymentLink: async () => {
        throw new Error('should not reuse')
      },
    } as never,
    {
      findById: async () => order,
      update: async () => {
        updated += 1
      },
    },
  )

  const result = await service.createOrReusePaymentLink('order-1', {
    amount_type: BOLD_AMOUNT_TYPE.CLOSE,
    amount: 12000,
    callback_url: 'https://example.com/webhooks/bold',
    description: 'Pedido pan',
  })

  assert.equal(result.reused, false)
  assert.equal(result.paymentId, 'PAY_1')
  assert.equal(result.checkoutUrl, 'https://checkout.bold.co/PAY_1')
  assert.equal(order.paymentId, 'PAY_1')
  assert.equal(updated, 1)
})

test('BoldPaymentLinkService reuses an existing payment id', async () => {
  const order = buildOrder({ paymentId: 'PAY_EXISTING' })
  let updated = 0
  const service = new BoldPaymentLinkService(
    {
      createPaymentLink: async () => {
        throw new Error('should not create a new link')
      },
      getPaymentLink: async (paymentLinkId: string) => {
        assert.equal(paymentLinkId, 'PAY_EXISTING')
        return { payment_link: 'PAY_EXISTING', url: 'https://checkout.bold.co/PAY_EXISTING' }
      },
    } as never,
    {
      findById: async () => order,
      update: async () => {
        updated += 1
      },
    },
  )

  const result = await service.createOrReusePaymentLink('order-1', {
    amount_type: BOLD_AMOUNT_TYPE.CLOSE,
    amount: 12000,
    callback_url: 'https://example.com/webhooks/bold',
    description: 'Pedido pan',
  })

  assert.equal(result.reused, true)
  assert.equal(result.paymentId, 'PAY_EXISTING')
  assert.equal(result.checkoutUrl, 'https://checkout.bold.co/PAY_EXISTING')
  assert.equal(updated, 0)
})

test('BoldPaymentLinkService requires a callback url', async () => {
  const order = buildOrder()
  const service = new BoldPaymentLinkService(
    {
      createPaymentLink: async () => ({ payment_link: 'PAY_1', url: 'https://checkout.bold.co/PAY_1' }),
      getPaymentLink: async () => ({ payment_link: 'PAY_1', url: 'https://checkout.bold.co/PAY_1' }),
    } as never,
    {
      findById: async () => order,
      update: async () => {},
    },
  )

  await assert.rejects(
    () =>
      service.createOrReusePaymentLink('order-1', {
        amount_type: BOLD_AMOUNT_TYPE.CLOSE,
        amount: 12000,
      } as never),
    ValidationError,
  )
})
