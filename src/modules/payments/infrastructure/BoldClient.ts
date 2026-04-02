import crypto from 'node:crypto'
import { ExternalServiceError, PaymentError } from '../../shared/errors.ts'
import {
  BOLD_AMOUNT_TYPE,
  type BoldAmountType,
  type BoldCreatePaymentLinkRequest,
  type BoldCreatePaymentLinkResponse,
  type BoldPaymentLinkResponse,
  type BoldPaymentMethodsResponse,
  type BoldWebhookSignatureVerifier,
} from '../domain/BoldTypes.ts'

export interface BoldTransportRequest {
  method?: string
  headers?: Record<string, string>
  body?: string
}

export interface BoldTransportResponse {
  ok: boolean
  status: number
  json(): Promise<unknown>
  text(): Promise<string>
}

export type BoldTransport = (url: string, init?: BoldTransportRequest) => Promise<BoldTransportResponse>

export interface BoldClientConfig {
  apiKey: string
  secretKey?: string
  baseUrl?: string
  transport?: BoldTransport
}

export class BoldClient implements BoldWebhookSignatureVerifier {
  private readonly apiKey: string
  private readonly secretKey?: string
  private readonly baseUrl: string
  private readonly transport: BoldTransport

  constructor(config: BoldClientConfig) {
    this.apiKey = config.apiKey
    this.secretKey = config.secretKey
    this.baseUrl = config.baseUrl ?? 'https://integrations.api.bold.co'
    this.transport = config.transport ?? this.defaultTransport
  }

  async createPaymentLink(
    request: BoldCreatePaymentLinkRequest,
  ): Promise<BoldCreatePaymentLinkResponse['payload']> {
    const response = await this.request<BoldCreatePaymentLinkResponse>(
      '/online/link/v1',
      'POST',
      request,
    )
    return response.payload
  }

  async listPaymentMethods(): Promise<BoldPaymentMethodsResponse['payload']> {
    const response = await this.request<BoldPaymentMethodsResponse>(
      '/online/link/v1/payment_methods',
      'GET',
    )
    return response.payload
  }

  async getPaymentLink(paymentLinkId: string): Promise<BoldPaymentLinkResponse['payload']> {
    const response = await this.request<BoldPaymentLinkResponse>(
      `/online/link/v1/${paymentLinkId}`,
      'GET',
    )
    return response.payload
  }

  verifyWebhookSignature(rawBody: string | Buffer, signature: string): boolean {
    if (!this.secretKey) {
      return false
    }

    const body = Buffer.isBuffer(rawBody) ? rawBody.toString('utf8') : rawBody
    const encodedBody = Buffer.from(body, 'utf8').toString('base64')
    const expectedSignature = crypto
      .createHmac('sha256', this.secretKey)
      .update(encodedBody)
      .digest('hex')

    const receivedSignature = Buffer.from(signature, 'hex')
    const expectedBuffer = Buffer.from(expectedSignature, 'hex')

    if (receivedSignature.length !== expectedBuffer.length) {
      return false
    }

    return crypto.timingSafeEqual(receivedSignature, expectedBuffer)
  }

  private async request<T>(
    path: string,
    method: 'GET' | 'POST',
    body?: unknown,
  ): Promise<T> {
    const response = await this.transport(`${this.baseUrl}${path}`, {
      method,
      headers: {
        Authorization: `x-api-key ${this.apiKey}`,
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    })

    const payload = (await response.json()) as T & { errors?: unknown[] }

    if (!response.ok) {
      const text = await response.text()
      throw new ExternalServiceError('Bold', `HTTP ${response.status}`, {
        status: response.status,
        body: text || payload,
      })
    }

    if (Array.isArray(payload.errors) && payload.errors.length > 0) {
      throw new PaymentError('Bold API request failed', payload.errors, {
        status: response.status,
        path,
      })
    }

    return payload
  }

  private defaultTransport: BoldTransport = async (url, init) => {
    const response = await fetch(url, init as RequestInit)
    return {
      ok: response.ok,
      status: response.status,
      json: async () => response.json(),
      text: async () => response.text(),
    }
  }
}

export { BOLD_AMOUNT_TYPE }
