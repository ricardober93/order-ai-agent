import { UnauthorizedError, ValidationError } from '../../shared/errors.ts'
import type {
  BoldWebhookOutcome,
  BoldWebhookPayload,
  BoldWebhookSignatureVerifier,
} from '../domain/BoldTypes.ts'
import {
  BOLD_WEBHOOK_OUTCOME,
  classifyBoldWebhookStatus,
  parseBoldWebhookPayload,
} from '../domain/BoldTypes.ts'
import type { MetricsCollector } from '../../metrics/application/MetricsCollector.ts'

export interface BoldOrderPaymentServicePort {
  markOrderAsPaid(paymentId: string): Promise<{
    id: string
    status: string
    customerId: string
    total: number
  }>
}

export interface BoldWebhookRequest {
  rawBody: string | Buffer
  signature: string
}

export interface BoldWebhookResult {
  paymentId: string
  outcome: BoldWebhookOutcome
  orderId?: string
  orderStatus?: string
  processed: boolean
}

export class BoldWebhookService {
  constructor(
    private signatureVerifier: BoldWebhookSignatureVerifier,
    private orderService: BoldOrderPaymentServicePort,
    private metricsCollector: MetricsCollector,
  ) {}

  async handle(request: BoldWebhookRequest): Promise<BoldWebhookResult> {
    if (!this.signatureVerifier.verifyWebhookSignature(request.rawBody, request.signature)) {
      throw new UnauthorizedError('Invalid Bold webhook signature')
    }

    const payload = this.parsePayload(request.rawBody)
    const outcome = classifyBoldWebhookStatus(payload.status)

    if (outcome === BOLD_WEBHOOK_OUTCOME.APPROVED) {
      const order = await this.orderService.markOrderAsPaid(payload.payment_id)
      await this.metricsCollector.trackPaymentCompleted(order.id, order.total, order.customerId, 'bold')
      return {
        paymentId: payload.payment_id,
        outcome,
        orderId: order.id,
        orderStatus: order.status,
        processed: true,
      }
    }

    return {
      paymentId: payload.payment_id,
      outcome,
      processed: false,
    }
  }

  private parsePayload(rawBody: string | Buffer): BoldWebhookPayload {
    try {
      return parseBoldWebhookPayload(rawBody)
    } catch (error) {
      if (error instanceof SyntaxError) {
        throw new ValidationError('Invalid Bold webhook JSON payload')
      }

      throw new ValidationError('Invalid Bold webhook payload')
    }
  }
}
