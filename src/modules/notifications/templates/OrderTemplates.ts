import { Money } from '../../shared/types.ts'
import { SERVICE_MODE } from '../../orders/domain/OrderTypes.ts'
import type { Order } from '../../orders/domain/Order.ts'

function formatMoney(amount: number): string {
  return Money.format(amount)
}

function formatItemLines(order: Order): string {
  return order.items
    .map((item, index) => {
      const modifiers = item.selectedModifiers
        .map((modifier) => `${modifier.modifierName} (+${formatMoney(modifier.priceAdjustment)})`)
        .join(', ')

      const modifierLine = modifiers ? ` | ${modifiers}` : ''
      const noteLine = item.notes ? ` | Nota: ${item.notes}` : ''

      return `${index + 1}. ${item.quantity} x ${item.productSnapshot.name}${modifierLine}${noteLine}`
    })
    .join('\n')
}

export function formatOrderSummary(order: Order): string {
  const serviceLabel =
    order.serviceMode === SERVICE_MODE.PICKUP ? 'Recoger en tienda' : 'Entrega a domicilio'

  return [
    `Pedido #${order.id}`,
    `Servicio: ${serviceLabel}`,
    `Items: ${order.getItemCount()}`,
    `Subtotal: ${formatMoney(order.getItemsTotal())}`,
    `Envío: ${formatMoney(order.deliveryFee)}`,
    `Total: ${formatMoney(order.total)}`,
    order.deliveryAddress ? `Dirección: ${order.deliveryAddress}` : 'Dirección: pickup',
    `Detalle:`,
    formatItemLines(order),
  ].join('\n')
}

export function buildAdminNewOrderMessage(order: Order): string {
  return [
    'Nuevo pedido recibido',
    formatOrderSummary(order),
    `Acción sugerida: @admin order ${order.id} status preparing`,
  ].join('\n\n')
}

export function buildAdminPaymentReceivedMessage(order: Order): string {
  return [
    'Pago aprobado',
    formatOrderSummary(order),
    `Revisar preparación: @admin order ${order.id} status ready`,
  ].join('\n\n')
}
