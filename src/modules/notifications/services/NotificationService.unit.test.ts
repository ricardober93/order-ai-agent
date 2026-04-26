import test from 'node:test'
import assert from 'node:assert/strict'
import { NotificationService } from './NotificationService.ts'
import { NotificationTargets } from '../config/NotificationTargets.ts'
import { NotificationTransport, type NotificationTextRequest } from '../transports/NotificationTransport.ts'
import { Order } from '../../orders/entities/Order.ts'
import { ORDER_STATUS, SERVICE_MODE } from '../../orders/types/OrderTypes.ts'
import { Money } from '../../shared/types.ts'

class FakeNotificationTransport extends NotificationTransport {
  messages: NotificationTextRequest[] = []

  async sendText(request: NotificationTextRequest): Promise<void> {
    this.messages.push(request)
  }
}

function buildOrder(
  status: typeof ORDER_STATUS[keyof typeof ORDER_STATUS] = ORDER_STATUS.PENDING_PAYMENT,
  overrides: Record<string, unknown> = {},
) {
  return new Order({
    _type: 'order',
    id: 'order-1',
    createdAt: Date.now(),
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
    ...overrides,
  })
}

test('NotificationService: new order reaches admin through transport', async () => {
  const transport = new FakeNotificationTransport()
  const service = new NotificationService(
    transport,
    new NotificationTargets('+573101112233', '+573004445566'),
  )

  const order = buildOrder()
  await service.notifyNewOrder(order)

  assert.equal(transport.messages.length, 1)
  assert.deepEqual(transport.messages[0], {
    from: '+573101112233',
    to: '+573004445566',
    text: [
      'Nuevo pedido recibido',
      [
        `Pedido #${order.id}`,
        'Servicio: Entrega a domicilio',
        `Items: ${order.getItemCount()}`,
        `Subtotal: ${Money.format(order.getItemsTotal())}`,
        `Envío: ${Money.format(order.deliveryFee)}`,
        `Total: ${Money.format(order.total)}`,
        'Dirección: Calle 1',
        'Detalle:',
        '1. 1 x Pan campesino',
      ].join('\n'),
      `Acción sugerida: @admin order ${order.id} status preparing`,
    ].join('\n\n'),
  })
})

test('NotificationService: payment link reaches the customer', async () => {
  const transport = new FakeNotificationTransport()
  const service = new NotificationService(
    transport,
    new NotificationTargets('+573101112233', '+573004445566'),
  )

  const order = buildOrder()
  await service.notifyPaymentLinkSent(order, 'https://pay.example/checkout')

  assert.equal(transport.messages.length, 1)
  assert.deepEqual(transport.messages[0], {
    from: '+573101112233',
    to: order.customerPhone,
    text: [
      'Aquí tienes tu link de pago Bold',
      `Pedido #${order.id}`,
      `Total: ${Money.format(order.total)}`,
      'https://pay.example/checkout',
      'Cuando el pago se confirme, te aviso por aquí.',
    ].join('\n\n'),
  })
})

test('NotificationService: paid and expired flows use customer/admin routing', async () => {
  const transport = new FakeNotificationTransport()
  const service = new NotificationService(
    transport,
    new NotificationTargets('+573101112233', '+573004445566'),
  )

  const order = buildOrder()
  await service.notifyNewPaidOrder(order)
  await service.notifyOrderStatusChange(order)
  await service.notifyPaymentExpired(order)
  await service.notifyOrderConfirmed(order)

  assert.equal(transport.messages.length, 4)
  assert.equal(transport.messages[0].to, '+573004445566')
  assert.equal(transport.messages[1].to, order.customerPhone)
  assert.equal(transport.messages[2].to, order.customerPhone)
  assert.equal(transport.messages[3].to, order.customerPhone)
})
