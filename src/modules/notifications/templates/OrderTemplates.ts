import { Money } from '../../shared/types.ts'
import { SERVICE_MODE } from '../../orders/types/OrderTypes.ts'
import type { Order } from '../../orders/entities/Order.ts'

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

export function buildAdminScreenshotReceivedMessage(
  order: Order,
  screenshotUrl: string,
  customerData: {
    amount: Money
    paymentDate?: string
    reference?: string
    paymentDescription?: string
  },
): string {
  const paymentInfo = [
    `Monto: ${formatMoney(customerData.amount)}`,
    customerData.paymentDate ? `Fecha: ${customerData.paymentDate}` : null,
    customerData.reference ? `Referencia: ${customerData.reference}` : null,
    customerData.paymentDescription ? `Descripción: ${customerData.paymentDescription}` : null,
  ]
    .filter(Boolean)
    .join('\n')

  return [
    '📸 Screenshot de pago recibido',
    formatOrderSummary(order),
    `Datos reportados por cliente:\n${paymentInfo}`,
    `\nPara validar: @admin order ${order.id} validate-payment`,
    `Para rechazar: @admin order ${order.id} reject-payment <razón>`,
    screenshotUrl ? `\nVer imagen: ${screenshotUrl}` : '',
  ].join('\n\n')
}

export function buildAdminPaymentReminderMessage(
  payments: { id: string; amount: Money; customerPhone: string }[],
): string {
  if (payments.length === 0) {
    return 'No hay pagos pendientes de validación.'
  }

  const paymentList = payments
    .map((p) => `- Pedido #${p.id}: ${formatMoney(p.amount)} (Cliente: ${p.customerPhone})`)
    .join('\n')

  return [
    `⏰ Recordatorio: ${payments.length} pago(s) esperando validación`,
    '',
    paymentList,
    '',
    'Ver lista: @admin pending-payments',
  ].join('\n')
}

export function buildAdminPaymentApprovedMessage(order: Order): string {
  return [
    '✅ Pago manual validado',
    formatOrderSummary(order),
    `El pago fue aprobado. El pedido está listo para preparación.`,
  ].join('\n\n')
}
