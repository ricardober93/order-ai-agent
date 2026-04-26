import { singleton } from '@wabot-dev/framework'
import {
  BOLD_AMOUNT_TYPE,
  BOLD_PAYMENT_METHOD,
  type BoldCreatePaymentLinkRequest,
  type BoldCreatePaymentLinkPayload,
  type BoldWebhookSignatureVerifier,
} from '../types/BoldTypes.ts'
import { PAYMENT_STATUS, PAYMENT_PROVIDER, Payment } from '../entities/Payment.ts'
import { NotFoundError, ValidationError } from '../../shared/errors.ts'
import { Money, UUID } from '../../shared/types.ts'
import type { PaymentRepositoryPort } from '../repositories/PaymentRepository.ts'
import type { Order } from '../../orders/entities/Order.ts'
import { ORDER_STATUS } from '../../orders/types/OrderTypes.ts'
import { ScheduleService } from '../../scheduling/services/ScheduleService.ts'
import {
  DEFAULT_EXPIRATION_HOURS,
  DEFAULT_REMINDER_INTERVAL_MINUTES,
  MAX_REMINDER_COUNT,
  PAYMENT_LINK_EXPIRATION_MINUTES,
} from '../../shared/constants.ts'

const PAYMENT_PROVIDER_CONFIG = process.env.PAYMENT_PROVIDER?.trim() || PAYMENT_PROVIDER.BOLD
const REMINDER_INTERVAL_MINUTES = parseInt(
  process.env.ADMIN_PAYMENT_REMINDER_MINUTES || String(DEFAULT_REMINDER_INTERVAL_MINUTES),
  10,
)
const EXPIRATION_HOURS = parseInt(
  process.env.ADMIN_PAYMENT_EXPIRATION_HOURS || String(DEFAULT_EXPIRATION_HOURS),
  10,
)

export interface PaymentGatewayPort extends BoldWebhookSignatureVerifier {
  createPaymentLink(request: BoldCreatePaymentLinkRequest): Promise<BoldCreatePaymentLinkPayload>
}

export interface OrderRepositoryPort {
  findById(id: string): Promise<Order | undefined>
  findByPaymentId(paymentId: string): Promise<Order | undefined>
  update(order: Order): Promise<void>
}

export interface NotificationServicePort {
  notifyPaymentLinkSent(order: Order, checkoutUrl: string): Promise<void>
  notifyNewPaidOrder(order: Order): Promise<void>
  notifyPaymentExpired(order: Order): Promise<void>
  notifyPaymentScreenshotReceived?(
    order: Order,
    screenshotUrl: string,
    customerData: PaymentCustomerData,
  ): Promise<void>
  notifyPaymentValidated?(order: Order): Promise<void>
  notifyPaymentRejected?(order: Order, reason: string): Promise<void>
  notifyAdminPaymentReminder?(pendingPayments: Payment[]): Promise<void>
  notifyAdminPaymentApproved?(order: Order): Promise<void>
}

export interface PaymentCustomerData {
  amount: Money
  paymentDate?: string
  reference?: string
  customerPhone: string
}

export interface CreatePaymentLinkOptions {
  callbackUrl: string
  paymentMethods?: Array<(typeof BOLD_PAYMENT_METHOD)[keyof typeof BOLD_PAYMENT_METHOD]>
  payerEmail?: string
  imageUrl?: string
  amountOverride?: Money
}

export interface BoldWebhookPayload {
  payment_id?: string
  status?: string
  transaction_id?: string
  order_id?: string
  link_id?: string
  data?: {
    payment_id?: string
    status?: string
    transaction_id?: string
    order_id?: string
    link_id?: string
  }
}

export function isManualPaymentEnabled(): boolean {
  return PAYMENT_PROVIDER_CONFIG === PAYMENT_PROVIDER.MANUAL
}

export function getPaymentProvider(): string {
  return PAYMENT_PROVIDER_CONFIG
}

@singleton()
export class PaymentService {
  constructor(
    private paymentRepo: PaymentRepositoryPort,
    private orderRepo: OrderRepositoryPort,
    private boldClient: PaymentGatewayPort,
    private notificationService: NotificationServicePort,
    private businessHoursService: ScheduleService,
  ) {}

  /**
   * Find order by payment ID. Used for admin validation workflows.
   */
  async findOrderByPaymentId(paymentId: string): Promise<Order | undefined> {
    return this.orderRepo.findByPaymentId(paymentId)
  }

  async createPaymentLink(orderId: string, options: CreatePaymentLinkOptions): Promise<Payment> {
    if (isManualPaymentEnabled()) {
      throw new ValidationError('Cannot create Bold payment link when PAYMENT_PROVIDER=manual')
    }
    if (!options.callbackUrl?.trim()) {
      throw new ValidationError('callbackUrl is required to create a Bold payment link')
    }

    await this.businessHoursService.assertBusinessOpen()

    const order = await this.orderRepo.findById(orderId)
    if (!order) {
      throw new NotFoundError('Order', orderId)
    }

    const isAwaitingDeposit = order.status === ORDER_STATUS.AWAITING_DEPOSIT
    const isPendingPayment = order.status === ORDER_STATUS.PENDING_PAYMENT

    if (!isAwaitingDeposit && !isPendingPayment) {
      throw new ValidationError(`Cannot create payment link for order in ${order.status} status`)
    }

    const paymentAmount = options.amountOverride ?? order.total

    const existingPayment = await this.paymentRepo.findByOrderId(order.id)
    if (
      existingPayment &&
      (existingPayment.status === PAYMENT_STATUS.COMPLETED ||
        (existingPayment.status === PAYMENT_STATUS.PENDING && existingPayment.checkoutUrl))
    ) {
      return existingPayment
    }

    const payment =
      existingPayment ??
      new Payment({
        id: UUID.generate(),
        createdAt: Date.now(),
        _type: 'payment',
        orderId: order.id,
        provider: 'bold',
        amount: paymentAmount,
        currency: 'COP',
        status: PAYMENT_STATUS.PENDING,
      })

    if (!existingPayment) {
      await this.paymentRepo.create(payment)
    }

    const expirationDate = new Date()
    expirationDate.setMinutes(expirationDate.getMinutes() + PAYMENT_LINK_EXPIRATION_MINUTES)

    const link = await this.boldClient.createPaymentLink({
      amount_type: BOLD_AMOUNT_TYPE.CLOSE,
      amount: paymentAmount,
      subtotal: order.getItemsTotal(),
      description: isAwaitingDeposit ? `Anticipo Pedido ${order.id}` : `Pedido ${order.id}`,
      callback_url: options.callbackUrl,
      payment_methods: options.paymentMethods ?? [BOLD_PAYMENT_METHOD.PAY_BY_LINK],
      payer_email: options.payerEmail,
      image_url: options.imageUrl,
      expiration_date: expirationDate.getTime(),
    })

    payment.attachCheckoutLink(link.payment_link, link.url, expirationDate)
    await this.paymentRepo.update(payment)

    if (order.paymentId !== payment.id) {
      order.attachPayment(payment.id)
      await this.orderRepo.update(order)
    }

    await this.notificationService.notifyPaymentLinkSent(order, link.url)

    return payment
  }

  async processPaymentWebhook(rawBody: string | Buffer, signature: string): Promise<Payment> {
    if (!this.boldClient.verifyWebhookSignature(rawBody, signature)) {
      throw new ValidationError('Invalid Bold webhook signature')
    }

    const body = typeof rawBody === 'string' ? rawBody : rawBody.toString('utf8')
    let parsed: BoldWebhookPayload
    try {
      parsed = JSON.parse(body) as BoldWebhookPayload
    } catch {
      throw new ValidationError('Bold webhook payload is not valid JSON')
    }
    const event = this.normalizeWebhookPayload(parsed)

    const payment =
      (event.providerPaymentId
        ? await this.paymentRepo.findByProviderPaymentId(event.providerPaymentId)
        : undefined) ??
      (event.orderId ? await this.paymentRepo.findByOrderId(event.orderId) : undefined)

    if (!payment) {
      throw new NotFoundError('Payment', event.providerPaymentId ?? event.orderId ?? 'unknown')
    }

    payment.syncBoldStatus(event.status, event.providerPaymentId)
    await this.paymentRepo.update(payment)

    if (payment.status === PAYMENT_STATUS.COMPLETED) {
      const order = await this.orderRepo.findByPaymentId(payment.id)
      if (!order) {
        throw new NotFoundError('Order by payment', payment.id)
      }
      if (order.status === ORDER_STATUS.AWAITING_DEPOSIT) {
        order.markDepositAsPaid()
        order.markAsPaid()
        await this.orderRepo.update(order)
        await this.notificationService.notifyNewPaidOrder(order)
      } else if (order.status === ORDER_STATUS.PENDING_PAYMENT) {
        order.markAsPaid()
        await this.orderRepo.update(order)
        await this.notificationService.notifyNewPaidOrder(order)
      }
    }

    if (payment.status === PAYMENT_STATUS.EXPIRED) {
      const order = await this.orderRepo.findByPaymentId(payment.id)
      if (order && order.status === ORDER_STATUS.PENDING_PAYMENT) {
        order.markAsExpired()
        await this.orderRepo.update(order)
        await this.notificationService.notifyPaymentExpired(order)
      }
    }

    return payment
  }

  async handleExpiredPayments(referenceDate: Date = new Date()): Promise<number> {
    const expiredPayments = await this.paymentRepo.findPendingBefore(referenceDate)

    for (const payment of expiredPayments) {
      payment.markAsExpired(referenceDate)
      await this.paymentRepo.update(payment)

      const order = await this.orderRepo.findByPaymentId(payment.id)
      if (order && order.status === ORDER_STATUS.PENDING_PAYMENT) {
        order.markAsExpired()
        await this.orderRepo.update(order)
        await this.notificationService.notifyPaymentExpired(order)
      }
    }

    return expiredPayments.length
  }

  async createManualPayment(orderId: string, amount: Money): Promise<Payment> {
    if (!isManualPaymentEnabled()) {
      throw new ValidationError('Manual payment is not enabled. Set PAYMENT_PROVIDER=manual')
    }

    const order = await this.orderRepo.findById(orderId)
    if (!order) {
      throw new NotFoundError('Order', orderId)
    }

    const isAwaitingDeposit = order.status === ORDER_STATUS.AWAITING_DEPOSIT
    const isPendingPayment = order.status === ORDER_STATUS.PENDING_PAYMENT

    if (!isAwaitingDeposit && !isPendingPayment) {
      throw new ValidationError(`Cannot create payment for order in ${order.status} status`)
    }

    const existingPayment = await this.paymentRepo.findByOrderId(orderId)
    if (existingPayment && existingPayment.status === PAYMENT_STATUS.COMPLETED) {
      return existingPayment
    }

    const payment =
      existingPayment ??
      new Payment({
        id: UUID.generate(),
        createdAt: Date.now(),
        _type: 'payment',
        orderId: order.id,
        provider: PAYMENT_PROVIDER.MANUAL,
        amount: amount ?? order.total,
        currency: 'COP',
        status: PAYMENT_STATUS.PENDING,
      })

    if (!existingPayment) {
      await this.paymentRepo.create(payment)
    }

    if (order.paymentId !== payment.id) {
      order.attachPayment(payment.id)
      await this.orderRepo.update(order)
    }

    return payment
  }

  async attachScreenshot(paymentId: string, screenshotUrl: string): Promise<Payment> {
    const payment = await this.paymentRepo.findById(paymentId)
    if (!payment) {
      throw new NotFoundError('Payment', paymentId)
    }

    payment.attachScreenshot(screenshotUrl)
    await this.paymentRepo.update(payment)

    const order = await this.orderRepo.findByPaymentId(paymentId)
    if (order) {
      const customerData: PaymentCustomerData = {
        amount: payment.amount,
        customerPhone: order.customerPhone,
      }
      if (this.notificationService.notifyPaymentScreenshotReceived) {
        await this.notificationService.notifyPaymentScreenshotReceived(
          order,
          screenshotUrl,
          customerData,
        )
      }
    }

    return payment
  }

  async validateManualPayment(paymentId: string, adminId: string): Promise<Payment> {
    const payment = await this.paymentRepo.findById(paymentId)
    if (!payment) {
      throw new NotFoundError('Payment', paymentId)
    }

    if (!payment.canBeValidated()) {
      throw new ValidationError('Cannot validate payment: requires screenshot')
    }

    payment.markAsValidated(adminId)
    await this.paymentRepo.update(payment)

    const order = await this.orderRepo.findByPaymentId(paymentId)
    if (order) {
      if (order.status === ORDER_STATUS.AWAITING_DEPOSIT) {
        order.markDepositAsPaid()
        if (payment.amount >= order.total) {
          order.markAsPaid()
          if (this.notificationService.notifyAdminPaymentApproved) {
            await this.notificationService.notifyAdminPaymentApproved(order)
          }
        }
        await this.orderRepo.update(order)
      } else if (order.status === ORDER_STATUS.PENDING_PAYMENT) {
        order.markAsPaid()
        await this.orderRepo.update(order)
        if (this.notificationService.notifyAdminPaymentApproved) {
          await this.notificationService.notifyAdminPaymentApproved(order)
        }
      }
      if (this.notificationService.notifyPaymentValidated) {
        await this.notificationService.notifyPaymentValidated(order)
      }
    }

    return payment
  }

  async rejectManualPayment(paymentId: string, adminId: string, reason: string): Promise<Payment> {
    const payment = await this.paymentRepo.findById(paymentId)
    if (!payment) {
      throw new NotFoundError('Payment', paymentId)
    }

    payment.markAsRejected(adminId, reason)
    await this.paymentRepo.update(payment)

    const order = await this.orderRepo.findByPaymentId(paymentId)
    if (order) {
      if (this.notificationService.notifyPaymentRejected) {
        await this.notificationService.notifyPaymentRejected(order, reason)
      }
    }

    return payment
  }

  async getPendingValidations(): Promise<Payment[]> {
    return this.paymentRepo.findAwaitingValidation()
  }

  async checkAndNotifyPendingValidations(): Promise<number> {
    if (!isManualPaymentEnabled()) {
      return 0
    }

    const pendingPayments =
      await this.paymentRepo.findAwaitingValidationOlderThan(REMINDER_INTERVAL_MINUTES)
    let notifiedCount = 0

    for (const payment of pendingPayments) {
      if (payment.reminderCount >= MAX_REMINDER_COUNT) {
        continue
      }

      const hoursWaiting = (Date.now() - payment.createdAt.getTime()) / (1000 * 60 * 60)
      if (hoursWaiting > EXPIRATION_HOURS) {
        await this.expirePayment(payment)
        continue
      }

      payment.incrementReminderCount()
      await this.paymentRepo.update(payment)
      notifiedCount++
    }

    if (notifiedCount > 0 && this.notificationService.notifyAdminPaymentReminder) {
      await this.notificationService.notifyAdminPaymentReminder(
        pendingPayments.filter((p) => p.reminderCount < MAX_REMINDER_COUNT),
      )
    }

    return notifiedCount
  }

  private async expirePayment(payment: Payment): Promise<void> {
    payment.markAsExpired()
    await this.paymentRepo.update(payment)

    const order = await this.orderRepo.findByPaymentId(payment.id)
    if (order && order.status === ORDER_STATUS.PENDING_PAYMENT) {
      order.markAsExpired()
      await this.orderRepo.update(order)
      await this.notificationService.notifyPaymentExpired(order)
    }
  }

  async getPaymentById(paymentId: string): Promise<Payment | undefined> {
    return this.paymentRepo.findById(paymentId)
  }

  async getPaymentByOrderId(orderId: string): Promise<Payment | undefined> {
    return this.paymentRepo.findByOrderId(orderId)
  }

  private normalizeWebhookPayload(payload: BoldWebhookPayload): {
    providerPaymentId?: string
    orderId?: string
    status: string
  } {
    const data = payload.data ?? {}
    const providerPaymentId =
      data.payment_id ?? payload.payment_id ?? data.link_id ?? payload.link_id
    const orderId = data.order_id ?? payload.order_id
    const status = (data.status ?? payload.status ?? '').trim()

    if (!status) {
      throw new ValidationError('Bold webhook payload is missing payment status')
    }

    return {
      providerPaymentId,
      orderId,
      status,
    }
  }
}
