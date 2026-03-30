import test from 'node:test';
import assert from 'node:assert/strict';
import { OrderRepository } from '../../../src/modules/orders/infrastructure/OrderRepository.ts';
import { Order } from '../../../src/modules/orders/domain/Order.ts';
import { setupNeonTestContext, teardownNeonTestContext } from '../helpers/neonTestDb.ts';

const hasNeon = Boolean(process.env.NEON_TEST_DATABASE_URL);

function buildOrder(overrides: Record<string, unknown> = {}) {
  return new Order({
    _type: 'order',
    customerId: 'cust-int-1',
    customerPhone: '+573001112233',
    status: 'pending_payment',
    items: [
      {
        orderId: '',
        productSnapshot: {
          id: 'prod-int-1',
          name: 'Pan aliñado',
          basePrice: 2500,
        },
        quantity: 2,
        selectedModifiers: [],
        unitPrice: 2500,
        subtotal: 5000,
      },
    ],
    total: 5000,
    deliveryAddress: 'Cra 10 # 20-30',
    deliveryFee: 0,
    expiresAt: new Date(Date.now() - 120_000).toISOString(),
    ...overrides,
  });
}

test(
  'OrderRepository: create/find/update/findAll/filter/delete in Neon',
  { skip: !hasNeon },
  async () => {
    const ctx = await setupNeonTestContext();
    const repo = new OrderRepository(ctx.pool, ctx.schemas.orders);

    try {
      const first = buildOrder();
      const second = buildOrder({
        customerId: 'cust-int-2',
        customerPhone: '+573004445566',
        status: 'paid',
        expiresAt: undefined,
      });

      await repo.create(first);
      await repo.create(second);

      const found = await repo.find(first.id);
      assert.ok(found);
      assert.equal(found?.customerId, 'cust-int-1');

      first.update({ notes: 'Sin ajonjolí' });
      await repo.update(first);
      const reread = await repo.find(first.id);
      assert.equal(reread?.notes, 'Sin ajonjolí');

      const all = await repo.findAll();
      assert.equal(all.length, 2);

      const byStatus = await repo.findByStatus('pending_payment');
      assert.equal(byStatus.length, 1);
      assert.equal(byStatus[0].id, first.id);

      const byCustomer = await repo.findByCustomer('cust-int-2');
      assert.equal(byCustomer.length, 1);
      assert.equal(byCustomer[0].id, second.id);

      const expired = await repo.findExpiredBefore(new Date());
      assert.equal(expired.length, 1);
      assert.equal(expired[0].id, first.id);

      await repo.delete(first);
      const afterDelete = await repo.find(first.id);
      assert.equal(afterDelete, null);
    } finally {
      await teardownNeonTestContext(ctx);
    }
  }
);
