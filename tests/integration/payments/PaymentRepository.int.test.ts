import test from 'node:test'
import assert from 'node:assert/strict'
import { PaymentRepository } from '../../../src/modules/payments/infrastructure/PaymentRepository.ts'
import { Payment, PAYMENT_STATUS } from '../../../src/modules/payments/domain/Payment.ts'
import { setupNeonTestContext, teardownNeonTestContext } from '../helpers/neonTestDb.ts'

const hasNeon = Boolean(process.env.NEON_TEST_DATABASE_URL)

function buildPayment(overrides: Record<string, unknown> = {}) {
  return new Payment({
    _type: 'payment',
    orderId: 'order-int-1',
    provider: 'bold',
    providerPaymentId: 'LNK_INT_1',
    amount: 12500,
    currency: 'COP',
    status: PAYMENT_STATUS.PENDING,
    checkoutUrl: 'https://checkout.bold.co/LNK_INT_1',
    expiresAt: new Date(Date.now() + 60_000).toISOString(),
    ...overrides,
  })
}

test(
  'PaymentRepository: create/find/update/filter/delete in Neon',
  { skip: !hasNeon },
  async () => {
    const ctx = await setupNeonTestContext()
    const repo = new PaymentRepository(ctx.pool, ctx.schemas.payments)

    try {
      const first = buildPayment()
      const second = buildPayment({
        orderId: 'order-int-2',
        providerPaymentId: 'SALE_INT_2',
        status: PAYMENT_STATUS.COMPLETED,
        paidAt: new Date().toISOString(),
        expiresAt: undefined,
      })
      const stalePending = buildPayment({
        orderId: 'order-int-3',
        providerPaymentId: 'PENDING_INT_3',
        expiresAt: new Date(Date.now() - 60_000).toISOString(),
      })

      await repo.create(first)
      await repo.create(second)
      await repo.create(stalePending)

      const found = await repo.find(first.id)
      assert.ok(found)
      assert.equal(found?.orderId, 'order-int-1')

      first.markAsFailed('retry later')
      await repo.update(first)
      const reread = await repo.find(first.id)
      assert.equal(reread?.status, PAYMENT_STATUS.FAILED)

      const byOrder = await repo.findByOrderId('order-int-2')
      assert.ok(byOrder)
      assert.equal(byOrder?.id, second.id)

      const byProvider = await repo.findByProviderPaymentId('SALE_INT_2')
      assert.ok(byProvider)
      assert.equal(byProvider?.id, second.id)

      const byStatus = await repo.findByStatus(PAYMENT_STATUS.FAILED)
      assert.equal(byStatus.length, 1)
      assert.equal(byStatus[0].id, first.id)

      const pendingBefore = await repo.findPendingBefore(new Date())
      assert.equal(pendingBefore.length, 1)
      assert.equal(pendingBefore[0].id, stalePending.id)

      await repo.delete(first)
      const afterDelete = await repo.find(first.id)
      assert.equal(afterDelete, null)
    } finally {
      await teardownNeonTestContext(ctx)
    }
  },
)
