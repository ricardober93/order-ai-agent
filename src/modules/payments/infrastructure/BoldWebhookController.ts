import { singleton, restController, onPost } from '@wabot-dev/framework'
import { IncomingMessage } from 'http'
import { ValidationError } from '../../shared/errors.ts'
import { PaymentService } from '../application/PaymentService.ts'

@singleton()
@restController('/webhooks/bold')
export class BoldWebhookController {
  constructor(private paymentService: PaymentService) {}

  @onPost({
    disableJsonParser: true,
    disableUrlEncodedParser: true,
  })
  async receiveWebhook(request: IncomingMessage) {
    const rawBody = await this.readRawBody(request)
    const signatureHeader = request.headers['x-bold-signature']
    const signature = Array.isArray(signatureHeader) ? signatureHeader[0] : signatureHeader

    if (!signature) {
      throw new ValidationError('Missing Bold webhook signature')
    }

    const payment = await this.paymentService.processPaymentWebhook(rawBody, signature)

    return {
      ok: true,
      paymentId: payment.id,
      status: payment.status,
    }
  }

  private async readRawBody(request: IncomingMessage): Promise<string> {
    const chunks: Buffer[] = []

    for await (const chunk of request) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk))
    }

    return Buffer.concat(chunks).toString('utf8')
  }
}
