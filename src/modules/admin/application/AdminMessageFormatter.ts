import { Money, Timestamp } from '../../shared/types.ts'
import { ORDER_STATUS } from '../../orders/domain/OrderTypes.ts'
import type { Order } from '../../orders/domain/Order.ts'
import type { Product } from '../../catalog/domain/Product.ts'
import { isManualPaymentEnabled } from '../../payments/application/PaymentService.ts'

export function buildAdminHelpMessage(): string {
  const commands = [
    'Comandos disponibles:',
    '@admin help',
    '@admin products',
    '@admin update-price <productId> --price=<pesos>',
    '@admin disable-product <productId>',
    '@admin enable-product <productId>',
    '@admin orders [--today]',
    '@admin order <orderId>',
    '@admin order <orderId> detail',
    '@admin order <orderId> status',
    '@admin order <orderId> status <preparing|ready|in_transit|delivered|cancelled>',
  ]

  if (isManualPaymentEnabled()) {
    commands.push(
      '',
      'Comandos de pago (PAYMENT_PROVIDER=manual):',
      '@admin order <orderId> view-screenshot',
      '@admin order <orderId> validate-payment',
      '@admin order <orderId> reject-payment <razón>',
      '@admin pending-payments',
      '@admin payment <paymentId> details',
    )
  }

  commands.push(
    '',
    'Comandos del bot:',
    '@admin bot',
    '@admin bot on',
    '@admin bot off',
  )

  commands.push(
    '',
    'Comandos de métricas:',
    '@admin metrics',
    '@admin metrics today',
    '@admin metrics yesterday',
    '@admin metrics week',
  )

  return commands.join('\n')
}

export function buildUnauthorizedMessage(): string {
  return 'No estás autorizado para usar los comandos de administración.'
}

export function buildMissingAdminsMessage(): string {
  return 'No hay números de administrador configurados. Revisa ADMIN_PHONE_NUMBERS.'
}

export function buildUnknownCommandMessage(): string {
  return ['Comando no reconocido.', 'Escribe `@admin help` para ver los comandos soportados.'].join(
    ' ',
  )
}

export function buildProductsMessage(products: Product[]): string {
  if (products.length === 0) {
    return 'No hay productos para mostrar.'
  }

  return [
    'Productos:',
    ...products.map((product) => {
      const status = product.isAvailable ? 'activo' : 'inactivo'
      return `- ${product.id} | ${product.name} | ${Money.format(product.basePrice)} | ${status}`
    }),
  ].join('\n')
}

export function buildProductUpdatedMessage(product: Product): string {
  return [
    'Producto actualizado:',
    `${product.id} | ${product.name}`,
    `Precio: ${Money.format(product.basePrice)}`,
    `Estado: ${product.isAvailable ? 'activo' : 'inactivo'}`,
  ].join('\n')
}

export function buildOrdersMessage(orders: Order[]): string {
  if (orders.length === 0) {
    return 'No hay pedidos para mostrar.'
  }

  return [
    'Pedidos:',
    ...orders.map((order) => {
      return `- ${order.id} | ${order.status} | ${order.customerPhone} | ${Money.format(order.total)}`
    }),
  ].join('\n')
}

export function buildOrderDetailMessage(order: Order): string {
  const items = order.items
    .map(
      (item) => `- ${item.quantity}x ${item.productSnapshot.name} (${Money.format(item.subtotal)})`,
    )
    .join('\n')

  return [
    `Pedido ${order.id}`,
    `Estado: ${order.status}`,
    `Cliente: ${order.customerPhone}`,
    `Canal: ${order.serviceMode}`,
    `Total: ${Money.format(order.total)}`,
    `Creado: ${Timestamp.format(order.createdAt)}`,
    `Entrega: ${order.deliveryAddress || 'pickup'}`,
    items ? `Items:\n${items}` : 'Items: sin items',
  ].join('\n')
}

export function buildOrderStatusUpdatedMessage(order: Order): string {
  return [
    'Pedido actualizado:',
    `${order.id} -> ${order.status}`,
    `Cliente: ${order.customerPhone}`,
  ].join('\n')
}

export function buildOrderCurrentStatusMessage(order: Order): string {
  return [
    `Pedido ${order.id}`,
    `Estado actual: ${order.status}`,
    `Siguiente paso: ${nextStepForStatus(order.status)}`,
  ].join('\n')
}

function nextStepForStatus(status: string): string {
  switch (status) {
    case ORDER_STATUS.CART:
      return 'confirmar pedido'
    case ORDER_STATUS.PENDING_PAYMENT:
      return 'esperar pago'
    case ORDER_STATUS.PAID:
      return 'preparar pedido'
    case ORDER_STATUS.PREPARING:
      return 'marcar listo'
    case ORDER_STATUS.READY:
      return 'entregar o despachar'
    case ORDER_STATUS.IN_TRANSIT:
      return 'confirmar entrega'
    case ORDER_STATUS.DELIVERED:
      return 'cerrar pedido'
    case ORDER_STATUS.CANCELLED:
      return 'sin acciones'
    case ORDER_STATUS.EXPIRED:
      return 'reenviar link de pago'
    default:
      return 'revisar manualmente'
  }
}
