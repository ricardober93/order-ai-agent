import { Entity, type IEntityData } from '@wabot-dev/framework'
import { Money, UUID } from '../../shared/types.ts'
import { ValidationError } from '../../shared/errors.ts'

export const PAYMENT_STATUS = {
  PENDING: 'pending',
  COMPLETED: 'completed',
  FAILED: 'failed',
  EXPIRED: 'expired',
  REFUNDED: 'refunded',
  AWAITING_VALIDATION: 'awaiting_validation',
} as const

export type PaymentStatus = (typeof PAYMENT_STATUS)[keyof typeof PAYMENT_STATUS]

export const PAYMENT_PROVIDER = {
  BOLD: 'bold',
  MANUAL: 'manual',
} as const

export type PaymentProvider = (typeof PAYMENT_PROVIDER)[keyof typeof PAYMENT_PROVIDER]

export const VALIDATION_METHOD = {
  MANUAL: 'manual',
  BOLD: 'bold',
  SCREENSHOT: 'screenshot',
} as const

export type ValidationMethod = (typeof VALIDATION_METHOD)[keyof typeof VALIDATION_METHOD]

export interface ValidationRecord {
  id: string
  action: 'screenshot_received' | 'validated' | 'rejected'
  screenshotUrl?: string
  performedBy?: string
  performedAt: string
  reason?: string
}

export interface IPaymentData extends IEntityData {
  _type?: 'payment'
  orderId: string
  provider: PaymentProvider
  providerPaymentId?: string
  amount: Money
  currency: 'COP'
  status: PaymentStatus
  checkoutUrl?: string
  paidAt?: string
  expiresAt?: string
  details?: Record<string, unknown>
  screenshotUrl?: string
  validationMethod?: ValidationMethod
  validatedBy?: string
  validatedAt?: string
  rejectionReason?: string
  reminderCount?: number
  lastReminderSentAt?: string
  validationHistory?: ValidationRecord[]
}

export const BOLD_PAYMENT_STATE = {
  ACTIVE: 'ACTIVE',
  SALE_APPROVED: 'SALE_APPROVED',
  SALE_REJECTED: 'SALE_REJECTED',
  EXPIRED: 'EXPIRED',
  VOID_APPROVED: 'VOID_APPROVED',
  VOID_REJECTED: 'VOID_REJECTED',
} as const

export type BoldPaymentState = (typeof BOLD_PAYMENT_STATE)[keyof typeof BOLD_PAYMENT_STATE]

export function mapBoldPaymentStatus(status: string): PaymentStatus {
  switch (status) {
    case BOLD_PAYMENT_STATE.ACTIVE:
      return PAYMENT_STATUS.PENDING
    case BOLD_PAYMENT_STATE.SALE_APPROVED:
      return PAYMENT_STATUS.COMPLETED
    case BOLD_PAYMENT_STATE.SALE_REJECTED:
      return PAYMENT_STATUS.FAILED
    case BOLD_PAYMENT_STATE.EXPIRED:
      return PAYMENT_STATUS.EXPIRED
    case BOLD_PAYMENT_STATE.VOID_APPROVED:
      return PAYMENT_STATUS.REFUNDED
    case BOLD_PAYMENT_STATE.VOID_REJECTED:
      return PAYMENT_STATUS.FAILED
    default:
      throw new ValidationError(`Unsupported Bold payment status: ${status}`)
  }
}

export class Payment extends Entity<IPaymentData> {
  get orderId(): string {
    return this.data.orderId
  }

  get id(): string {
    return this.data.id ?? ''
  }

  get createdAt(): Date {
    return this.data.createdAt ? new Date(this.data.createdAt) : new Date()
  }

  get provider(): PaymentProvider {
    return this.data.provider
  }

  get providerPaymentId(): string | undefined {
    return this.data.providerPaymentId
  }

  get amount(): Money {
    return this.data.amount
  }

  get currency(): 'COP' {
    return this.data.currency
  }

  get status(): PaymentStatus {
    return this.data.status
  }

  get checkoutUrl(): string | undefined {
    return this.data.checkoutUrl
  }

  get paidAt(): Date | undefined {
    return this.data.paidAt ? new Date(this.data.paidAt) : undefined
  }

  get expiresAt(): Date | undefined {
    return this.data.expiresAt ? new Date(this.data.expiresAt) : undefined
  }

  get metadata(): Record<string, unknown> | undefined {
    return this.data.details
  }

  get screenshotUrl(): string | undefined {
    return this.data.screenshotUrl
  }

  get validationMethod(): ValidationMethod | undefined {
    return this.data.validationMethod
  }

  get validatedBy(): string | undefined {
    return this.data.validatedBy
  }

  get validatedAt(): Date | undefined {
    return this.data.validatedAt ? new Date(this.data.validatedAt) : undefined
  }

  get rejectionReason(): string | undefined {
    return this.data.rejectionReason
  }

  get reminderCount(): number {
    return this.data.reminderCount ?? 0
  }

  get lastReminderSentAt(): Date | undefined {
    return this.data.lastReminderSentAt ? new Date(this.data.lastReminderSentAt) : undefined
  }

  get validationHistory(): ValidationRecord[] {
    return this.data.validationHistory ?? []
  }

  get isAwaitingValidation(): boolean {
    return this.data.status === PAYMENT_STATUS.AWAITING_VALIDATION
  }

  canBeValidated(): boolean {
    return this.isAwaitingValidation && this.data.screenshotUrl !== undefined
  }

  attachScreenshot(url: string): void {
    const data = this.data as IPaymentData
    data.screenshotUrl = url
    data.status = PAYMENT_STATUS.AWAITING_VALIDATION
    data.validationMethod = VALIDATION_METHOD.SCREENSHOT
    this.addToHistory({
      action: 'screenshot_received',
      screenshotUrl: url,
    })
  }

  markAsValidated(adminId: string): void {
    if (!this.canBeValidated()) {
      throw new ValidationError('Cannot validate payment: requires screenshot')
    }
    const data = this.data as IPaymentData
    data.status = PAYMENT_STATUS.COMPLETED
    data.validatedBy = adminId
    data.validatedAt = new Date().toISOString()
    data.paidAt = new Date().toISOString()
    this.addToHistory({
      action: 'validated',
      performedBy: adminId,
    })
  }

  markAsRejected(adminId: string, reason: string): void {
    const data = this.data as IPaymentData
    data.status = PAYMENT_STATUS.FAILED
    data.rejectionReason = reason
    data.validatedBy = adminId
    data.validatedAt = new Date().toISOString()
    this.addToHistory({
      action: 'rejected',
      performedBy: adminId,
      reason,
    })
  }

  incrementReminderCount(): void {
    const data = this.data as IPaymentData
    data.reminderCount = (data.reminderCount ?? 0) + 1
    data.lastReminderSentAt = new Date().toISOString()
  }

  private addToHistory(record: Omit<ValidationRecord, 'id' | 'performedAt'>): void {
    const data = this.data as IPaymentData
    const history = data.validationHistory ?? []
    history.push({
      id: UUID.generate(),
      ...record,
      performedAt: new Date().toISOString(),
    })
    data.validationHistory = history
  }

  attachCheckoutLink(providerPaymentId: string, checkoutUrl: string, expiresAt?: Date): void {
    const data = this.data as IPaymentData
    data.providerPaymentId = providerPaymentId
    data.checkoutUrl = checkoutUrl
    data.status = PAYMENT_STATUS.PENDING
    if (expiresAt) {
      data.expiresAt = expiresAt.toISOString()
    }
  }

  markAsCompleted(providerPaymentId: string, paidAt: Date = new Date()): void {
    const data = this.data as IPaymentData
    data.providerPaymentId = providerPaymentId
    data.status = PAYMENT_STATUS.COMPLETED
    data.paidAt = paidAt.toISOString()
    data.details = {
      ...(data.details || {}),
      completedAt: paidAt.toISOString(),
    }
  }

  markAsFailed(reason: string): void {
    const data = this.data as IPaymentData
    data.status = PAYMENT_STATUS.FAILED
    data.details = {
      ...(data.details || {}),
      failureReason: reason,
      failedAt: new Date().toISOString(),
    }
  }

  markAsExpired(expiresAt: Date = new Date()): void {
    const data = this.data as IPaymentData
    data.status = PAYMENT_STATUS.EXPIRED
    data.expiresAt = expiresAt.toISOString()
    data.details = {
      ...(data.details || {}),
      expiredAt: expiresAt.toISOString(),
    }
  }

  markAsRefunded(providerPaymentId?: string): void {
    const data = this.data as IPaymentData
    if (providerPaymentId) {
      data.providerPaymentId = providerPaymentId
    }
    data.status = PAYMENT_STATUS.REFUNDED
    data.details = {
      ...(data.details || {}),
      refundedAt: new Date().toISOString(),
    }
  }

  syncBoldStatus(status: string, providerPaymentId?: string): void {
    const paymentStatus = mapBoldPaymentStatus(status)
    const data = this.data as IPaymentData
    data.status = paymentStatus

    if (providerPaymentId) {
      data.providerPaymentId = providerPaymentId
    }

    if (paymentStatus === PAYMENT_STATUS.COMPLETED) {
      data.paidAt = new Date().toISOString()
    }

    if (paymentStatus === PAYMENT_STATUS.EXPIRED) {
      data.expiresAt = new Date().toISOString()
    }
  }
}
