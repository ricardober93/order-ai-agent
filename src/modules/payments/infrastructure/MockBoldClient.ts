import type {
  BoldCreatePaymentLinkRequest,
  BoldCreatePaymentLinkResponse,
  BoldPaymentLinkResponse,
  BoldPaymentMethodsResponse,
  BoldWebhookSignatureVerifier,
} from '../domain/BoldTypes.ts'

export class MockBoldClient implements BoldWebhookSignatureVerifier {
  private counter = 0
  private paymentLinks: Map<string, { payment_link: string; url: string }> = new Map()

  async createPaymentLink(
    _request: BoldCreatePaymentLinkRequest,
  ): Promise<BoldCreatePaymentLinkResponse['payload']> {
    this.counter++
    const paymentId = `MOCK_PAY_${this.counter}`
    const url = `http://localhost:3000/mock-pay/${paymentId}`

    this.paymentLinks.set(paymentId, { payment_link: paymentId, url })

    return {
      payment_link: paymentId,
      url,
    }
  }

  async getPaymentLink(paymentLinkId: string): Promise<BoldPaymentLinkResponse['payload']> {
    return {
      api_version: 1,
      id: paymentLinkId,
      url: `http://localhost:3000/mock-pay/${paymentLinkId}`,
      total: 0,
      subtotal: 0,
      tip_amount: 0,
      taxes: [],
      status: 'active',
      expiration_date: null,
      creation_date: Date.now(),
      description: null,
      payment_method: null,
      transaction_id: null,
      amount_type: 'CLOSE',
      is_sandbox: true,
    }
  }

  async listPaymentMethods(): Promise<BoldPaymentMethodsResponse['payload']> {
    return {
      payment_methods: ['CREDIT_CARD', 'NEQUI', 'PAY_BY_LINK'],
    }
  }

  verifyWebhookSignature(_rawBody: string | Buffer, _signature: string): boolean {
    return true
  }
}
