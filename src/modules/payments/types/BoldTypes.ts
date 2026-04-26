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
  url?: string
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

export const BOLD_WEBHOOK_OUTCOME = {
  APPROVED: 'approved',
  PENDING: 'pending',
  FAILED: 'failed',
  IGNORED: 'ignored',
} as const

export type BoldWebhookOutcome = (typeof BOLD_WEBHOOK_OUTCOME)[keyof typeof BOLD_WEBHOOK_OUTCOME]

export interface BoldWebhookPayload {
  payment_id: string
  status: string
  transaction_id?: string | null
  payment_method?: BoldPaymentMethod | string | null
  amount?: Money | number | string
  currency?: string
  [key: string]: unknown
}

export interface BoldWebhookParseResult {
  payload: BoldWebhookPayload
  outcome: BoldWebhookOutcome
}

export interface BoldWebhookSignatureVerifier {
  verifyWebhookSignature(rawBody: string | Buffer, signature: string): boolean
}

export function isBoldWebhookPayload(value: unknown): value is BoldWebhookPayload {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return false
  }

  const payload = value as Record<string, unknown>
  return typeof payload.payment_id === 'string' && payload.payment_id.trim().length > 0 &&
    typeof payload.status === 'string' && payload.status.trim().length > 0
}

export function parseBoldWebhookPayload(rawBody: string | Buffer): BoldWebhookPayload {
  const body = Buffer.isBuffer(rawBody) ? rawBody.toString('utf8') : rawBody
  const parsed = JSON.parse(body) as unknown

  if (!isBoldWebhookPayload(parsed)) {
    throw new Error('Invalid Bold webhook payload')
  }

  return parsed
}

export function classifyBoldWebhookStatus(status: string): BoldWebhookOutcome {
  const normalized = status.trim().toUpperCase()

  if (['APPROVED', 'PAID', 'COMPLETED', 'SUCCESS', 'SUCCEEDED'].includes(normalized)) {
    return BOLD_WEBHOOK_OUTCOME.APPROVED
  }

  if (['PENDING', 'IN_PROCESS', 'PROCESSING', 'WAITING', 'AUTHORIZED'].includes(normalized)) {
    return BOLD_WEBHOOK_OUTCOME.PENDING
  }

  if (['DECLINED', 'REJECTED', 'FAILED', 'VOIDED', 'CANCELLED', 'CANCELED', 'EXPIRED'].includes(normalized)) {
    return BOLD_WEBHOOK_OUTCOME.FAILED
  }

  return BOLD_WEBHOOK_OUTCOME.IGNORED
}
