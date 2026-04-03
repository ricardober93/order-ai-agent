import { restController, onPost, CustomError } from '@wabot-dev/framework'
import type { IncomingMessage } from 'node:http'
import { BoldWebhookService } from '../modules/payments/application/BoldWebhookService.ts'
import {
  NotFoundError,
  UnauthorizedError,
  ValidationError,
  OrderStateError,
} from '../modules/shared/errors.ts'

@restController({ path: '/webhooks/bold' })
export class BoldWebhookController {
  constructor(private boldWebhookService: BoldWebhookService) {}

  @onPost({ disableJsonParser: true, disableUrlEncodedParser: true })
  async receive(request: IncomingMessage) {
    const rawBody = await readRawBody(request)
    const signature = extractBoldSignature(request.headers)

    if (!signature) {
      throw new CustomError({
        httpCode: 400,
        message: 'Missing Bold signature header',
        code: 'VALIDATION_ERROR',
      })
    }

    try {
      return await this.boldWebhookService.handle({ rawBody, signature })
    } catch (error) {
      throw mapWebhookError(error)
    }
  }
}

function extractBoldSignature(headers: IncomingMessage['headers']): string | undefined {
  const preferredHeader = (process.env.BOLD_WEBHOOK_SIGNATURE_HEADER?.trim().toLowerCase() ||
    'x-bold-signature')

  const candidates = [
    preferredHeader,
    'x-bold-signature',
    'x-signature',
    'bold-signature',
  ]

  for (const candidate of candidates) {
    const value = headers[candidate]
    if (typeof value === 'string' && value.trim().length > 0) {
      return value.trim()
    }
    if (Array.isArray(value) && value.length > 0 && value[0].trim().length > 0) {
      return value[0].trim()
    }
  }

  return undefined
}

async function readRawBody(request: IncomingMessage): Promise<string> {
  const chunks: Buffer[] = []

  for await (const chunk of request) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk))
  }

  return Buffer.concat(chunks).toString('utf8')
}

function mapWebhookError(error: unknown): Error {
  if (error instanceof UnauthorizedError) {
    return new CustomError({
      httpCode: 401,
      message: error.message,
      code: error.code,
      info: error.context,
    })
  }

  if (error instanceof ValidationError) {
    return new CustomError({
      httpCode: 400,
      message: error.message,
      code: error.code,
      info: error.context,
    })
  }

  if (error instanceof NotFoundError) {
    return new CustomError({
      httpCode: 404,
      message: error.message,
      code: error.code,
      info: error.context,
    })
  }

  if (error instanceof OrderStateError) {
    return new CustomError({
      httpCode: 409,
      message: error.message,
      code: error.code,
      info: error.context,
    })
  }

  if (error instanceof Error) {
    return new CustomError({
      httpCode: 500,
      message: error.message,
      code: 'INTERNAL_ERROR',
    })
  }

  return new CustomError({
    httpCode: 500,
    message: 'Unknown webhook error',
    code: 'INTERNAL_ERROR',
  })
}
