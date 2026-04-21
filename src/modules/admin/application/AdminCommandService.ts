import { singleton } from '@wabot-dev/framework'
import { Money } from '../../shared/types.ts'
import { isDomainError, NotFoundError, ValidationError } from '../../shared/errors.ts'
import { ORDER_STATUS } from '../../orders/domain/OrderTypes.ts'
import type { Order } from '../../orders/domain/Order.ts'
import type { ProductService } from '../../catalog/application/ProductService.ts'
import type { OrderService } from '../../orders/application/OrderService.ts'
import type { PaymentService } from '../../payments/application/PaymentService.ts'
import { isManualPaymentEnabled } from '../../payments/application/PaymentService.ts'
import { AdminAuthorization } from './AdminAuthorization.ts'
import { AdminConfig } from './AdminConfig.ts'
import { parseAdminCommand } from './AdminCommandParser.ts'
import type { BotAdminHandler } from '../../bot-control/application/BotAdminHandler.ts'
import {
  buildAdminHelpMessage,
  buildMissingAdminsMessage,
  buildOrderCurrentStatusMessage,
  buildOrderDetailMessage,
  buildOrderStatusUpdatedMessage,
  buildOrdersMessage,
  buildProductUpdatedMessage,
  buildProductsMessage,
  buildUnauthorizedMessage,
  buildUnknownCommandMessage,
} from './AdminMessageFormatter.ts'
import { NotificationService } from '../../notifications/application/NotificationService.ts'
import type { MetricsCollector } from '../../metrics/application/MetricsCollector.ts'
import type { MetricsAdminHandler } from '../../metrics/infrastructure/MetricsAdminHandler.ts'
import { MetricsFormatter } from '../../metrics/application/MetricsFormatter.ts'

type AdminOrderStatus =
  | typeof ORDER_STATUS.PREPARING
  | typeof ORDER_STATUS.READY
  | typeof ORDER_STATUS.IN_TRANSIT
  | typeof ORDER_STATUS.DELIVERED
  | typeof ORDER_STATUS.CANCELLED

@singleton()
export class AdminCommandService {
  constructor(
    private readonly authorization: AdminAuthorization,
    private readonly config: AdminConfig,
    private readonly productService: ProductService,
    private readonly orderService: OrderService,
    private readonly paymentService: PaymentService,
    private readonly notificationService: NotificationService,
    private readonly metricsHandler: MetricsAdminHandler,
    private readonly metricsCollector: MetricsCollector,
    private readonly botAdminHandler: BotAdminHandler,
  ) {}

  canHandle(text?: string): boolean {
    return Boolean(parseAdminCommand(text, this.config.prefix))
  }

  async handle(text: string | undefined, senderId?: string): Promise<string | null> {
    const command = parseAdminCommand(text, this.config.prefix)
    if (!command) {
      return null
    }

    try {
      if (!this.authorization.hasAdminsConfigured()) {
        return buildMissingAdminsMessage()
      }

      if (!this.authorization.isAdmin(senderId)) {
        return buildUnauthorizedMessage()
      }

      switch (command.command) {
        case 'help':
        case '?':
          return buildAdminHelpMessage()
        case 'products':
        case 'list-products':
          return buildProductsMessage(
            await this.productService.listProducts({ availableOnly: false }),
          )
        case 'update-price':
          return await this.updatePrice(command.args)
        case 'disable-product':
          return await this.toggleProduct(command.args, false)
        case 'enable-product':
          return await this.toggleProduct(command.args, true)
        case 'orders':
          return await this.listOrders(command.args)
        case 'order':
          return await this.orderCommand(command.args, senderId)
        case 'pending-payments':
          return await this.listPendingPayments()
        case 'payment':
          return await this.paymentDetailsCommand(command.args)
        case 'metrics':
          return await this.metricsHandler.handle(command.args)
        case 'bot':
          return await this.botAdminHandler.handle(command.args, senderId)
        default:
          return buildUnknownCommandMessage()
      }
    } catch (error) {
      if (
        isDomainError(error) ||
        error instanceof ValidationError ||
        error instanceof NotFoundError
      ) {
        return error.message
      }
      throw error
    }
  }

  private async updatePrice(args: string[]): Promise<string> {
    const productId = args[0]
    const priceArg = args.find((arg) => arg.startsWith('--price='))
    const priceValue = priceArg?.split('=').slice(1).join('=')

    if (!productId || !priceValue) {
      throw new ValidationError('Usage: @admin update-price <productId> --price=<pesos>')
    }

    const pesos = Number.parseInt(priceValue, 10)
    if (!Number.isFinite(pesos) || pesos < 0) {
      throw new ValidationError('Price must be a positive integer in pesos')
    }

    const product = await this.productService.updateProduct(productId, {
      basePrice: Money.fromPesos(pesos),
    })

    return buildProductUpdatedMessage(product)
  }

  private async toggleProduct(args: string[], enabled: boolean): Promise<string> {
    const productId = args[0]
    if (!productId) {
      throw new ValidationError(
        `Usage: @admin ${enabled ? 'enable' : 'disable'}-product <productId>`,
      )
    }

    const product = enabled
      ? await this.productService.activateProduct(productId)
      : await this.productService.deactivateProduct(productId)

    return buildProductUpdatedMessage(product)
  }

  private async listOrders(args: string[]): Promise<string> {
    const today = args.includes('--today')
    const orders = await this.orderService.listOrders({ today })
    return buildOrdersMessage(orders)
  }

  private async orderCommand(args: string[], senderId?: string): Promise<string> {
    const orderId = args[0]
    if (!orderId) {
      throw new ValidationError('Usage: @admin order <orderId> [status [<new-status>]]')
    }

    const action = args[1]?.toLowerCase()
    if (!action || action === 'detail') {
      const order = await this.orderService.getOrder(orderId)
      await this.metricsCollector.trackConversationWithHuman(
        order.customerId,
        senderId || 'unknown',
        'admin order detail',
      )
      return buildOrderDetailMessage(order)
    }

    if (action === 'status' && args.length === 2) {
      const order = await this.orderService.getOrder(orderId)
      return buildOrderCurrentStatusMessage(order)
    }

    if (action === 'status') {
      const newStatus = args[2] as AdminOrderStatus | undefined
      if (!newStatus || !isAllowedOrderStatus(newStatus)) {
        throw new ValidationError(
          'Usage: @admin order <orderId> status <preparing|ready|in_transit|delivered|cancelled>',
        )
      }

      const order = await this.orderService.updateOrderStatus({
        orderId,
        newStatus,
      })
      return buildOrderStatusUpdatedMessage(order)
    }

    if (!isManualPaymentEnabled()) {
      const order = await this.orderService.getOrder(orderId)
      return buildOrderDetailMessage(order)
    }

    if (action === 'view-screenshot') {
      return await this.viewPaymentScreenshot(orderId)
    }

    if (action === 'validate-payment') {
      if (!senderId) {
        throw new ValidationError('No se pudo identificar al administrador')
      }
      return await this.validatePayment(orderId, senderId)
    }

    if (action === 'reject-payment') {
      const reason = args.slice(2).join(' ') || 'Screenshot no válido'
      if (!senderId) {
        throw new ValidationError('No se pudo identificar al administrador')
      }
      return await this.rejectPayment(orderId, senderId, reason)
    }

    const order = await this.orderService.getOrder(orderId)
    return buildOrderDetailMessage(order)
  }

  private async viewPaymentScreenshot(orderId: string): Promise<string> {
    if (!isManualPaymentEnabled()) {
      throw new ValidationError('Pagos manuales deshabilitados. Usa PAYMENT_PROVIDER=manual')
    }

    const payment = await this.paymentService.getPaymentByOrderId(orderId)
    if (!payment) {
      throw new NotFoundError('Payment', orderId)
    }

    if (!payment.screenshotUrl) {
      throw new ValidationError('No hay screenshot asociado a este pago')
    }

    await this.notificationService.notifyPaymentScreenshotReceived(
      {} as Order,
      payment.screenshotUrl,
      { amount: payment.amount, customerPhone: '' },
    )

    return `Screenshot del pago: ${payment.screenshotUrl}`
  }

  private async validatePayment(orderId: string, adminId: string): Promise<string> {
    if (!isManualPaymentEnabled()) {
      throw new ValidationError('Pagos manuales deshabilitados. Usa PAYMENT_PROVIDER=manual')
    }

    const payment = await this.paymentService.getPaymentByOrderId(orderId)
    if (!payment) {
      throw new NotFoundError('Payment', orderId)
    }

    await this.paymentService.validateManualPayment(payment.id, adminId)
    return 'Pago validado correctamente ✓'
  }

  private async rejectPayment(orderId: string, adminId: string, reason: string): Promise<string> {
    if (!isManualPaymentEnabled()) {
      throw new ValidationError('Pagos manuales deshabilitados. Usa PAYMENT_PROVIDER=manual')
    }

    const payment = await this.paymentService.getPaymentByOrderId(orderId)
    if (!payment) {
      throw new NotFoundError('Payment', orderId)
    }

    await this.paymentService.rejectManualPayment(payment.id, adminId, reason)
    return `Pago rechazado. El cliente será notificado.`
  }

  private async listPendingPayments(): Promise<string> {
    if (!isManualPaymentEnabled()) {
      throw new ValidationError('Pagos manuales deshabilitados. Usa PAYMENT_PROVIDER=manual')
    }

    const payments = await this.paymentService.getPendingValidations()
    const paymentsWithPhone = await Promise.all(
      payments.map(async (p) => {
        const order = await this.paymentService['orderRepo'].findByPaymentId(p.id)
        return {
          id: p.id,
          amount: p.amount,
          customerPhone: order?.customerPhone || 'N/A',
        }
      }),
    )

    return buildPendingPaymentsList(paymentsWithPhone)
  }

  private async paymentDetailsCommand(args: string[]): Promise<string> {
    const paymentId = args[0]
    if (!paymentId) {
      throw new ValidationError('Usage: @admin payment <paymentId> details')
    }

    if (!isManualPaymentEnabled()) {
      throw new ValidationError('Pagos manuales deshabilitados. Usa PAYMENT_PROVIDER=manual')
    }

    const payment = await this.paymentService.getPaymentById(paymentId)
    if (!payment) {
      throw new NotFoundError('Payment', paymentId)
    }

    const order = await this.paymentService['orderRepo'].findByPaymentId(paymentId)
    if (!order) {
      throw new NotFoundError('Order by payment', paymentId)
    }

    return buildPaymentDetails(payment, order)
  }
}

function isAllowedOrderStatus(status: string): status is AdminOrderStatus {
  return [
    ORDER_STATUS.PREPARING,
    ORDER_STATUS.READY,
    ORDER_STATUS.IN_TRANSIT,
    ORDER_STATUS.DELIVERED,
    ORDER_STATUS.CANCELLED,
  ].includes(status as AdminOrderStatus)
}

function buildPaymentValidationCommandsHelp(): string {
  return `Comandos de pagos (solo cuando PAYMENT_PROVIDER=manual):
  @admin order <id> view-screenshot   - Ver imagen del pago
  @admin order <id> validate-payment - Aprobar pago manual
  @admin order <id> reject-payment <razón> - Rechazar pago
  @admin pending-payments             - Ver pagos pendientes
  @admin payment <id> details         - Ver detalles del pago`
}

function buildPendingPaymentsList(
  payments: { id: string; amount: Money; customerPhone: string }[],
): string {
  if (payments.length === 0) {
    return 'No hay pagos pendientes de validación.'
  }

  const list = payments
    .map((p) => {
      return `- Pedido #${p.id}: ${Money.format(p.amount)} (Cliente: ${p.customerPhone})`
    })
    .join('\n')

  return `Pagos esperando validación:\n${list}`
}

function buildPaymentDetails(payment: any, order: any): string {
  const history = payment.validationHistory || []
  const historyText =
    history.length > 0
      ? '\nHistorial:\n' +
        history
          .map(
            (h: any) =>
              `- ${h.action}: ${h.performedAt}${h.performedBy ? ` (${h.performedBy})` : ''}${h.reason ? ` - ${h.reason}` : ''}`,
          )
          .join('\n')
      : ''

  return [
    `Pago #${payment.id}`,
    `Pedido: ${order.id}`,
    `Monto: ${Money.format(payment.amount)}`,
    `Estado: ${payment.status}`,
    `Proveedor: ${payment.provider}`,
    payment.screenshotUrl ? `Screenshot: ${payment.screenshotUrl}` : '',
    payment.validatedBy ? `Validado por: ${payment.validatedBy}` : '',
    payment.validatedAt ? `Fecha validación: ${payment.validatedAt}` : '',
    payment.rejectionReason ? `Razón rechazo: ${payment.rejectionReason}` : '',
    `Recordatorios: ${payment.reminderCount || 0}`,
    historyText,
  ]
    .filter(Boolean)
    .join('\n')
}
