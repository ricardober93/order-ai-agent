import test from 'node:test'
import assert from 'node:assert/strict'
import { SalesAssistantModule } from './SalesAssistantModule.ts'
import { Customer } from '../customers/entities/Customer.ts'
import { Order } from '../orders/entities/Order.ts'
import { ORDER_STATUS } from '../orders/types/OrderTypes.ts'

function buildChat() {
  return {
    connections: [{ chatType: 'PRIVATE', channelName: 'cmd', id: '+573001234567' }],
    getConnectionByChannel(channelName: string) {
      return this.connections.find((connection) => connection.channelName === channelName) ?? null
    },
  }
}

function buildCustomer() {
  return new Customer({
    _type: 'customer',
    id: 'cust-1',
    createdAt: Date.now(),
    phoneNumber: '+573001234567',
    name: 'Ana',
    defaultAddress: 'Calle 10 # 5-20',
  })
}

function buildOrder() {
  return new Order({
    _type: 'order',
    id: 'order-1',
    createdAt: Date.now(),
    customerId: 'cust-1',
    customerPhone: '+573001234567',
    status: ORDER_STATUS.PENDING_PAYMENT,
    items: [
      {
        orderId: 'order-1',
        productSnapshot: {
          id: 'prod-1',
          name: 'Pan de queso',
          basePrice: 4000,
        },
        quantity: 2,
        selectedModifiers: [],
        unitPrice: 4000,
        subtotal: 8000,
      },
    ],
    total: 8000,
    deliveryAddress: 'Calle 10 # 5-20',
    deliveryFee: 0,
  })
}

test('SalesAssistantModule: returns catalog and customer context', async () => {
  const customer = buildCustomer()
  const module = new SalesAssistantModule(
    buildChat() as never,
    {
      resolveOrCreateFromSender: async () => customer,
      updateDefaultAddress: async () => customer,
    } as never,
    {
      listProducts: async () => [
        {
          id: 'prod-1',
          name: 'Pan de queso',
          description: 'Pan artesanal',
          basePrice: 4000,
          isAvailable: true,
          imageUrl: undefined,
          categoryId: undefined,
        },
      ],
    } as never,
    {
      addToCart: async () => ({
        customerId: customer.id,
        customerPhone: customer.phoneNumber,
        total: 4000,
        deliveryFee: 0,
        items: [
          {
            productId: 'prod-1',
            productName: 'Pan de queso',
            quantity: 1,
            unitPrice: 4000,
            subtotal: 4000,
          },
        ],
      }),
      updateQuantity: async () => ({
        customerId: customer.id,
        customerPhone: customer.phoneNumber,
        total: 4000,
        deliveryFee: 0,
        items: [],
      }),
      removeFromCart: async () => ({
        customerId: customer.id,
        customerPhone: customer.phoneNumber,
        total: 0,
        deliveryFee: 0,
        items: [],
      }),
      clearCart: async () => {},
      confirmCart: async () => buildOrder(),
    } as never,
    {
      listOrders: async () => [buildOrder()],
    } as never,
    {
      createPaymentLink: async () => ({
        id: 'payment-1',
        orderId: 'order-1',
        amount: 8000,
        status: 'pending',
        checkoutUrl: 'https://pay.example.com',
        providerPaymentId: 'bold-1',
      }),
    } as never,
    {
      notifyOrderConfirmed: async () => {},
      notifyNewOrder: async () => {},
    } as never,
    {
      trackConversationClosed: async () => {},
      trackOrderCreated: async () => {},
    } as never,
  )

  const catalog = await module.showCatalog({
    search: '',
    categoryId: '',
    availableOnly: true,
  })

  assert.equal(catalog.customer.id, customer.id)
  assert.match(catalog.message, /Pan de queso/)

  const cart = await module.addToCart({
    productId: 'prod-1',
    quantity: 1,
    selectedModifiersJson: '[]',
    notes: '',
  })

  assert.equal(cart.customer.id, customer.id)
  assert.match(cart.message, /Carrito actualizado/)

  const order = await module.confirmOrder({
    deliveryAddress: '',
    serviceMode: 'delivery',
    deliveryFeePesos: 0,
    notes: '',
  })

  assert.equal(order.order.status, ORDER_STATUS.PENDING_PAYMENT)
  assert.match(order.message, /Pedido #order-1/)

  const payment = await module.createPaymentLink({
    callbackUrl: 'https://example.com/webhooks/bold',
    payerEmail: 'cliente@example.com',
    imageUrl: '',
  })

  assert.equal(payment.orderId, 'order-1')
  assert.equal(payment.payment.checkoutUrl, 'https://pay.example.com')
})
