import type { Money } from '../../shared/types.ts'

export const BOLD_AMOUNT_TYPE = {
  OPEN: 'OPEN',
  CLOSE: 'CLOSE',
} as const

export type BoldAmountType = (typeof BOLD_AMOUNT_TYPE)[keyof typeof BOLD_AMOUNT_TYPE]

export const BOLD_PAYMENT_METHOD = {
  CREDIT_CARD: 'CREDIT_CARD',
  PSE: 'PSE',
  BOTON_BANCOLOMBIA: 'BOTON_BANCOLOMBIA',
  NEQUI: 'NEQUI',
  PAY_BY_LINK: 'PAY_BY_LINK',
} as const

export type BoldPaymentMethod = (typeof BOLD_PAYMENT_METHOD)[keyof typeof BOLD_PAYMENT_METHOD]

export interface BoldTax {
  type: string
  base: Money
  value: Money
}

export interface BoldCreatePaymentLinkRequest {
  amount_type: BoldAmountType
  amount?: Money
  subtotal?: Money
  tip_amount?: Money
  taxes?: BoldTax[]
  description?: string
  expiration_date?: number
  callback_url?: string
  payment_methods?: BoldPaymentMethod[]
  payer_email?: string
  image_url?: string
}

export interface BoldCreatePaymentLinkPayload {
  payment_link: string
  url: string
}

export interface BoldCreatePaymentLinkResponse {
  payload: BoldCreatePaymentLinkPayload
  errors: unknown[]
}

export interface BoldPaymentMethodsPayload {
  payment_methods: BoldPaymentMethod[]
}

export interface BoldPaymentMethodsResponse {
  payload: BoldPaymentMethodsPayload
  errors: unknown[]
}

export interface BoldPaymentLinkDetails {
  api_version: number
  id: string
  total: Money
  subtotal: Money
  tip_amount: Money
  taxes: BoldTax[]
  status: string
  expiration_date: number | null
  creation_date: number
  description: string | null
  payment_method: BoldPaymentMethod | string | null
  transaction_id: string | null
  amount_type: BoldAmountType | string
  is_sandbox: boolean
}

export interface BoldPaymentLinkResponse {
  payload: BoldPaymentLinkDetails
  errors: unknown[]
}

export interface BoldWebhookSignatureVerifier {
  verifyWebhookSignature(rawBody: string | Buffer, signature: string): boolean
}
