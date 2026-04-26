import test from 'node:test'
import assert from 'node:assert/strict'
import { AdminAuthorization } from './AdminAuthorization.ts'
import { AdminCommandService } from './AdminCommandService.ts'
import { AdminConfig } from '../config/AdminConfig.ts'
import { Order } from '../../orders/entities/Order.ts'
import { Product } from '../../catalog/entities/Product.ts'
import { ORDER_STATUS } from '../../orders/types/OrderTypes.ts'
import { Money } from '../../shared/types.ts'
import { OrderStateError } from '../../shared/errors.ts'

function buildConfig(rawPhones: string) {
  return new AdminConfig({
    requireString: (_name: string, options?: { default?: string }) =>
      rawPhones || options?.default || '',
  } as never)
}

function buildProduct(overrides: Record<string, unknown> = {}) {
  return new Product({
    _type: 'product',
    id: 'prod-1',
    createdAt: Date.now(),
    name: 'Pan aliñado',
    basePrice: Money.fromPesos(2500),
    isAvailable: true,
    modifierGroups: [],
    ...overrides,
  })
}

function buildOrder(overrides: Record<string, unknown> = {}) {
  return new Order({
    _type: 'order',
    id: 'order-1',
    createdAt: Date.now(),
    customerId: 'cust-1',
    customerPhone: '+573001112233',
    status: ORDER_STATUS.PAID,
    items: [
      {
        orderId: '',
        productSnapshot: {
          id: 'prod-1',
          name: 'Pan aliñado',
          basePrice: Money.fromPesos(2500),
        },
        quantity: 2,
        selectedModifiers: [],
        unitPrice: Money.fromPesos(2500),
        subtotal: Money.fromPesos(5000),
      },
    ],
    total: Money.fromPesos(5000),
    deliveryAddress: 'Cra 10 # 20-30',
    deliveryFee: 0,
    ...overrides,
  })
}

function buildService(rawPhones: string) {
  const config = buildConfig(rawPhones)
  const product = buildProduct()
  const order = buildOrder()

  const calls = {
    listProducts: 0,
    updateProduct: 0,
    activateProduct: 0,
    deactivateProduct: 0,
    listOrders: 0,
    getOrder: 0,
    updateOrderStatus: 0,
  }

  const productService = {
    listProducts: async (options?: { availableOnly?: boolean }) => {
      calls.listProducts += 1
      assert.deepEqual(options, { availableOnly: false })
      return [product]
    },
    updateProduct: async (productId: string, request: { basePrice?: number }) => {
      calls.updateProduct += 1
      assert.equal(productId, product.id)
      assert.equal(request.basePrice, Money.fromPesos(12500))
      product.changeBasePrice(request.basePrice ?? product.basePrice)
      return product
    },
    activateProduct: async (productId: string) => {
      calls.activateProduct += 1
      assert.equal(productId, product.id)
      product.activate()
      return product
    },
    deactivateProduct: async (productId: string) => {
      calls.deactivateProduct += 1
      assert.equal(productId, product.id)
      product.deactivate()
      return product
    },
  }

  const orderService = {
    listOrders: async (options?: { today?: boolean }) => {
      calls.listOrders += 1
      assert.deepEqual(options, { today: true })
      return [order]
    },
    getOrder: async (orderId: string) => {
      calls.getOrder += 1
      assert.equal(orderId, order.id)
      return order
    },
    updateOrderStatus: async (request: { orderId: string; newStatus: string }) => {
      calls.updateOrderStatus += 1
      assert.equal(request.orderId, order.id)
      assert.equal(request.newStatus, ORDER_STATUS.PREPARING)
      order.startPreparation()
      return order
    },
  }

  const paymentService = {
    getPaymentByOrderId: async () => undefined,
    getPaymentById: async () => undefined,
    getPendingValidations: async () => [],
    validateManualPayment: async () => {
      throw new Error('not implemented')
    },
    rejectManualPayment: async () => {
      throw new Error('not implemented')
    },
  }

  const notificationService = {
    notifyPaymentScreenshotReceived: async () => {},
  }

  const metricsHandler = {
    handle: async () => 'Metrics mock',
  }

  const metricsCollector = {
    trackConversationWithHuman: async () => {},
  }

  const botAdminHandler = {
    handle: async () => 'Bot mock',
  }

  const service = new AdminCommandService(
    new AdminAuthorization(config),
    config,
    productService as never,
    orderService as never,
    paymentService as never,
    notificationService as never,
    metricsHandler as never,
    metricsCollector as never,
    botAdminHandler as never,
  )

  return { service, calls, product, order }
}

test('AdminCommandService: routes admin commands and enforces authorization', async () => {
  const { service } = buildService('+573001112233')

  assert.equal(service.canHandle('@admin products'), true)
  assert.equal(service.canHandle('@adminhelp'), false)

  const help = await service.handle('@admin', '+573001112233')
  assert.ok(help?.includes('Comandos disponibles'))

  const unauthorized = await service.handle('@admin products', '+573009999999')
  assert.equal(unauthorized, 'No estás autorizado para usar los comandos de administración.')
})

test('AdminCommandService: lists products, updates price, toggles availability and handles orders', async () => {
  const { service, calls, product, order } = buildService('+573001112233')

  const products = await service.handle('@admin products', '+573001112233')
  assert.ok(products?.includes('Pan aliñado'))
  assert.equal(calls.listProducts, 1)

  const price = await service.handle('@admin update-price prod-1 --price=12500', '+573001112233')
  assert.ok(price?.includes('Producto actualizado'))
  assert.equal(calls.updateProduct, 1)

  const disabled = await service.handle('@admin disable-product prod-1', '+573001112233')
  assert.ok(disabled?.includes('inactivo'))
  assert.equal(calls.deactivateProduct, 1)

  const enabled = await service.handle('@admin enable-product prod-1', '+573001112233')
  assert.ok(enabled?.includes('activo'))
  assert.equal(calls.activateProduct, 1)

  const orders = await service.handle('@admin orders --today', '+573001112233')
  assert.ok(orders?.includes('Pedidos'))
  assert.equal(calls.listOrders, 1)

  const current = await service.handle('@admin order order-1', '+573001112233')
  assert.ok(current?.includes('Pedido order-1'))
  assert.ok(current?.includes('Items:'))
  assert.equal(calls.getOrder, 1)

  const statusSummary = await service.handle('@admin order order-1 status', '+573001112233')
  assert.ok(statusSummary?.includes('Estado actual'))
  assert.equal(calls.getOrder, 2)

  const status = await service.handle('@admin order order-1 status preparing', '+573001112233')
  assert.ok(status?.includes('Pedido actualizado'))
  assert.equal(calls.updateOrderStatus, 1)
  assert.equal(order.status, ORDER_STATUS.PREPARING)
})

test('AdminCommandService: invalid commands return friendly usage errors', async () => {
  const { service } = buildService('+573001112233')

  const invalidPrice = await service.handle('@admin update-price prod-1', '+573001112233')
  assert.equal(invalidPrice, 'Usage: @admin update-price <productId> --price=<pesos>')

  const invalidOrder = await service.handle('@admin order', '+573001112233')
  assert.equal(invalidOrder, 'Usage: @admin order <orderId> [status [<new-status>]]')

  const unknown = await service.handle('@admin unknown', '+573001112233')
  assert.equal(
    unknown,
    'Comando no reconocido. Escribe `@admin help` para ver los comandos soportados.',
  )
})

test('AdminCommandService: reports missing admins when configuration is empty', async () => {
  const { service } = buildService('')

  const reply = await service.handle('@admin help', '+573001112233')
  assert.equal(reply, 'No hay números de administrador configurados. Revisa ADMIN_PHONE_NUMBERS.')
})

test('AdminCommandService: returns domain errors instead of throwing them', async () => {
  const unsafeService = new AdminCommandService(
    new AdminAuthorization(buildConfig('+573001112233')),
    buildConfig('+573001112233'),
    {
      listProducts: async () => [],
      updateProduct: async () => buildProduct(),
      activateProduct: async () => buildProduct(),
      deactivateProduct: async () => buildProduct(),
    } as never,
    {
      listOrders: async () => [],
      getOrder: async () => buildOrder(),
      updateOrderStatus: async () => {
        throw new OrderStateError(ORDER_STATUS.PAID, ORDER_STATUS.PREPARING)
      },
    } as never,
    {
      getPaymentByOrderId: async () => undefined,
      getPaymentById: async () => undefined,
      getPendingValidations: async () => [],
    } as never,
    {
      notifyPaymentScreenshotReceived: async () => {},
    } as never,
    {
      handle: async () => 'Metrics mock',
    } as never,
    {
      trackConversationWithHuman: async () => {},
    } as never,
    {
      handle: async () => 'Bot mock',
    } as never,
  )

  const reply = await unsafeService.handle('@admin order order-1 status preparing', '+573001112233')
  assert.equal(reply, 'Cannot transition order from paid to preparing')
})

test('AdminCommandService: routes bot commands to BotAdminHandler', async () => {
  const config = buildConfig('+573001112233')
  const botCalls: { args: string[]; senderId?: string }[] = []

  const botAdminHandler = {
    handle: async (args: string[], senderId?: string) => {
      botCalls.push({ args, senderId })
      return 'Bot status: ACTIVO'
    },
  }

  const service = new AdminCommandService(
    new AdminAuthorization(config),
    config,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
    botAdminHandler as never,
  )

  const reply = await service.handle('@admin bot', '+573001112233')
  assert.equal(reply, 'Bot status: ACTIVO')
  assert.equal(botCalls.length, 1)
  assert.deepEqual(botCalls[0].args, [])
  assert.equal(botCalls[0].senderId, '+573001112233')

  const onReply = await service.handle('@admin bot on', '+573001112233')
  assert.equal(onReply, 'Bot status: ACTIVO')
  assert.equal(botCalls.length, 2)
  assert.deepEqual(botCalls[1].args, ['on'])
})

test('AdminCommandService: non-admin cannot use bot commands', async () => {
  const { service } = buildService('+573001112233')

  const unauthorized = await service.handle('@admin bot off', '+573009999999')
  assert.equal(unauthorized, 'No estás autorizado para usar los comandos de administración.')
})
