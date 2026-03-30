import test from 'node:test';
import assert from 'node:assert/strict';
import { OrderService } from './OrderService.ts';
import { Order } from '../domain/Order.ts';
import { ValidationError } from '../../shared/errors.ts';

function buildOrder(status: string, overrides: Record<string, unknown> = {}) {
  return new Order({
    _type: 'order',
    id: `${status}-id`,
    createdAt: Date.now(),
    customerId: 'cust-ord-1',
    customerPhone: '+573001234567',
    status,
    items: [
      {
        orderId: '',
        productSnapshot: {
          id: 'prod-1',
          name: 'Pan',
          basePrice: 3000,
        },
        quantity: 1,
        selectedModifiers: [],
        unitPrice: 3000,
        subtotal: 3000,
      },
    ],
    total: 3000,
    deliveryAddress: 'Calle 1',
    deliveryFee: 0,
    ...overrides,
  });
}

test('OrderService: updateOrderStatus follows valid path', async () => {
  const order = buildOrder('paid');
  let updated = 0;
  let notified = 0;

  const service = new OrderService(
    {
      findById: async () => order,
      update: async () => {
        updated += 1;
      },
    },
    {
      notifyOrderStatusChange: async () => {
        notified += 1;
      },
    }
  );

  const out = await service.updateOrderStatus({ orderId: order.id, newStatus: 'preparing' });
  assert.equal(out.status, 'preparing');
  assert.equal(updated, 1);
  assert.equal(notified, 1);
});

test('OrderService: invalid manual status transition is rejected', async () => {
  const order = buildOrder('paid');

  const service = new OrderService(
    {
      findById: async () => order,
      update: async () => {},
    },
    {
      notifyOrderStatusChange: async () => {},
    }
  );

  await assert.rejects(
    () => service.updateOrderStatus({ orderId: order.id, newStatus: 'expired' }),
    ValidationError
  );
});

test('OrderService: cancelOrder updates and returns order', async () => {
  const order = buildOrder('pending_payment');
  let updated = 0;

  const service = new OrderService(
    {
      findById: async () => order,
      update: async () => {
        updated += 1;
      },
    },
    {
      notifyOrderStatusChange: async () => {},
    }
  );

  const out = await service.cancelOrder(order.id, 'User requested');
  assert.equal(out.status, 'cancelled');
  assert.equal(updated, 1);
});

test('OrderService: processExpiredPayments marks only pending orders as expired', async () => {
  const pending = buildOrder('pending_payment', { expiresAt: new Date(Date.now() - 60_000).toISOString() });
  const paid = buildOrder('paid', { id: 'paid-id' });
  let updated = 0;
  let expiredNotified = 0;

  const service = new OrderService(
    {
      findExpiredBefore: async () => [pending, paid],
      update: async () => {
        updated += 1;
      },
      findById: async () => pending,
    },
    {
      notifyPaymentExpired: async () => {
        expiredNotified += 1;
      },
    }
  );

  const processed = await service.processExpiredPayments();
  assert.equal(processed, 2);
  assert.equal(updated, 1);
  assert.equal(expiredNotified, 1);
  assert.equal(pending.status, 'expired');
});

test('OrderService: listOrders delegates by filters', async () => {
  const sample = [buildOrder('paid')];
  let called: string | undefined;
  const service = new OrderService(
    {
      findToday: async () => {
        called = 'today';
        return sample;
      },
      findByStatus: async () => {
        called = 'status';
        return sample;
      },
      findByCustomer: async () => {
        called = 'customer';
        return sample;
      },
      findAll: async () => {
        called = 'all';
        return sample;
      },
    },
    {}
  );

  await service.listOrders({ today: true });
  assert.equal(called, 'today');
  await service.listOrders({ status: 'paid' });
  assert.equal(called, 'status');
  await service.listOrders({ customerId: 'cust-ord-1' });
  assert.equal(called, 'customer');
  await service.listOrders();
  assert.equal(called, 'all');
});
