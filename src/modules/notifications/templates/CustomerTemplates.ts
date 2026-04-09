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

export function buildCustomerManualPaymentRequestMessage(order: Order): string {
  return [
    'Tu pedido está listo',
    `Pedido #${order.id}`,
    `Total: ${formatMoney(order.total)}`,
    '',
    'Por favor envía una captura de pantalla de tu comprobante de pago.',
    'Nuestro equipo lo revisará y te confirmará una vez validado.',
  ].join('\n\n')
}

export function buildCustomerPaymentValidatedMessage(order: Order): string {
  return [
    '✅ Tu pago ha sido confirmado',
    `Pedido #${order.id}`,
    `Total: ${formatMoney(order.total)}`,
    '',
    'Gracias por tu compra. Tu pedido está siendo preparado.',
  ].join('\n\n')
}

export function buildCustomerPaymentRejectedMessage(order: Order, reason: string): string {
  return [
    '❌ No pudimos validar tu pago',
    `Pedido #${order.id}`,
    `Total: ${formatMoney(order.total)}`,
    '',
    `Razón: ${reason}`,
    '',
    'Por favor envía una nueva imagen más clara de tu comprobante de pago.',
  ].join('\n\n')
}

export function buildCustomerPaymentExpiredManualMessage(order: Order): string {
  return [
    '⏰ Tu pago no fue validado a tiempo',
    `Pedido #${order.id}`,
    `Total: ${formatMoney(order.total)}`,
    '',
    'El tiempo para validar tu pago expiró (24 horas).',
    'Si deseas continuar con tu pedido, por favor escríbenos para iniciar un nuevo proceso de pago.',
  ].join('\n\n')
}
