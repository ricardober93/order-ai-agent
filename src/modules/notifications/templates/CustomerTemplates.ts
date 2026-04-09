import { Money } from '../../shared/types.ts'
import { ORDER_STATUS, SERVICE_MODE } from '../../orders/domain/OrderTypes.ts'
import type { Order } from '../../orders/domain/Order.ts'
import { formatOrderSummary } from './OrderTemplates.ts'

function formatMoney(amount: number): string {
  return Money.format(amount)
}

function buildProgressBar(order: Order): string {
  const steps =
    order.serviceMode === SERVICE_MODE.PICKUP
      ? [
          ORDER_STATUS.CART,
          ORDER_STATUS.PENDING_PAYMENT,
          ORDER_STATUS.PAID,
          ORDER_STATUS.PREPARING,
          ORDER_STATUS.READY,
          ORDER_STATUS.DELIVERED,
          ORDER_STATUS.CANCELLED,
          ORDER_STATUS.EXPIRED,
        ]
      : [
          ORDER_STATUS.CART,
          ORDER_STATUS.AWAITING_DEPOSIT,
          ORDER_STATUS.PENDING_PAYMENT,
          ORDER_STATUS.PAID,
          ORDER_STATUS.PREPARING,
          ORDER_STATUS.READY,
          ORDER_STATUS.IN_TRANSIT,
          ORDER_STATUS.DELIVERED,
          ORDER_STATUS.CANCELLED,
          ORDER_STATUS.EXPIRED,
        ]

  const currentIndex = steps.indexOf(order.status)

  return steps
    .map((step, index) => {
      if (index < currentIndex) return '■'
      if (index === currentIndex) return '▶'
      return '□'
    })
    .join(' ')
}

export function buildCustomerOrderConfirmedMessage(order: Order): string {
  return [
    'Tu pedido quedó confirmado',
    formatOrderSummary(order),
    'En breve te comparto el link de pago.',
  ].join('\n\n')
}

export function buildCustomerPaymentLinkMessage(order: Order, checkoutUrl: string): string {
  return [
    'Aquí tienes tu link de pago Bold',
    `Pedido #${order.id}`,
    `Total: ${formatMoney(order.total)}`,
    checkoutUrl,
    'Cuando el pago se confirme, te aviso por aquí.',
  ].join('\n\n')
}

export function buildCustomerStatusUpdateMessage(order: Order): string {
  return [
    'Actualización de tu pedido',
    formatOrderSummary(order),
    `Progreso: ${buildProgressBar(order)}`,
  ].join('\n\n')
}

export function buildCustomerPaymentExpiredMessage(order: Order, checkoutUrl?: string): string {
  return [
    'Tu link de pago expiró',
    `Pedido #${order.id}`,
    `Total: ${formatMoney(order.total)}`,
    checkoutUrl ? `Nuevo link: ${checkoutUrl}` : 'Escríbenos para generar un nuevo link de pago.',
  ].join('\n\n')
}
