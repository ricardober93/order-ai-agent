import { NotFoundError, ValidationError } from '../../shared/errors.ts'
import type {
  BoldCreatePaymentLinkRequest,
  BoldCreatePaymentLinkPayload,
  BoldPaymentLinkResponse,
  BoldPaymentMethodsResponse,
  BoldWebhookSignatureVerifier,
} from '../types/BoldTypes.ts'
import type { Order } from '../../orders/entities/Order.ts'

export interface BoldPaymentLinkOrderRepositoryPort {
  findById(id: string): Promise<Order | undefined>
  update(order: Order): Promise<void>
}

export interface BoldPaymentLinkResult {
  orderId: string
  paymentId: string
  checkoutUrl: string
  reused: boolean
}

export interface BoldPaymentLinkClient extends BoldWebhookSignatureVerifier {
  createPaymentLink(request: BoldCreatePaymentLinkRequest): Promise<BoldCreatePaymentLinkPayload>
  getPaymentLink(paymentLinkId: string): Promise<BoldPaymentLinkResponse['payload']>
  listPaymentMethods(): Promise<BoldPaymentMethodsResponse['payload']>
}

export class BoldPaymentLinkService {
  constructor(
    private boldClient: BoldPaymentLinkClient,
    private orderRepo: BoldPaymentLinkOrderRepositoryPort,
  ) {}

  async createOrReusePaymentLink(
    orderId: string,
    request: BoldCreatePaymentLinkRequest,
  ): Promise<BoldPaymentLinkResult> {
    const order = await this.orderRepo.findById(orderId)
    if (!order) {
      throw new NotFoundError('Order', orderId)
    }

    if (!request.callback_url?.trim()) {
      throw new ValidationError('Bold payment links require a callback_url')
    }

    if (order.paymentId) {
      const paymentLink = await this.boldClient.getPaymentLink(order.paymentId)
      return {
        orderId: order.id,
        paymentId: order.paymentId,
        checkoutUrl: paymentLink.url ?? `https://checkout.bold.co/${paymentLink.id}`,
        reused: true,
      }
    }

    const paymentLink = await this.boldClient.createPaymentLink(request)
    order.attachPayment(paymentLink.payment_link)
    await this.orderRepo.update(order)

    return {
      orderId: order.id,
      paymentId: paymentLink.payment_link,
      checkoutUrl: paymentLink.url,
      reused: false,
    }
  }
}
