import test from 'node:test'
import assert from 'node:assert/strict'
import { NotificationService } from './NotificationService.ts'
import { Order } from '../../orders/domain/Order.ts'
import { ORDER_STATUS, SERVICE_MODE } from '../../orders/domain/OrderTypes.ts'

function buildOrder(status: typeof ORDER_STATUS[keyof typeof ORDER_STATUS] = ORDER_STATUS.PENDING_PAYMENT) {
  return new Order({
    id: 'order-1',
    createdAt: Date.now(),
    _type: 'order',
    customerId: 'cust-1',
    customerPhone: '+573001234567',
    serviceMode: SERVICE_MODE.DELIVERY,
    status,
    items: [
      {
        orderId: 'order-1',
        productSnapshot: {
          id: 'prod-1',
          name: 'Pan campesino',
          basePrice: 5000,
        },
        quantity: 1,
        selectedModifiers: [],
        unitPrice: 5000,
        subtotal: 5000,
      },
    ],
    total: 6500,
    deliveryAddress: 'Calle 1',
    deliveryFee: 1500,
  })
}

test('NotificationService sends customer and admin messages', async () => {
  const logs: string[] = []
  const originalLog = console.log
  console.log = (...args: unknown[]) => {
    logs.push(args.map((value) => String(value)).join(' '))
  }

  try {
    const service = new NotificationService()
    const order = buildOrder()

    await service.notifyNewOrder(order)
    await service.notifyPaymentLinkSent(order, 'https://checkout.bold.co/LNK_1')
    await service.notifyPaymentExpired(order)

    assert.ok(logs.some((line) => line.includes('Nuevo pedido recibido')))
    assert.ok(logs.some((line) => line.includes('Aquí tienes tu link de pago Bold')))
    assert.ok(logs.some((line) => line.includes('Tu link de pago expiró')))
  } finally {
    console.log = originalLog
  }
})
