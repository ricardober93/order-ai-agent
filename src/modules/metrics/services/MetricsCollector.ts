import { injectable, Logger } from '@wabot-dev/framework'
import type { MetricRepository } from '../repositories/MetricRepository.ts'
import { MetricRecord } from '../entities/MetricRecord.ts'
import type { Order } from '../../orders/entities/Order.ts'
import type { Money } from '../../shared/types.ts'
import type { AbandonContext } from '../types/MetricTypes.ts'

@injectable()
export class MetricsCollector {
  private logger = new Logger('metrics:collector')

  constructor(private repo: MetricRepository) {}

  async trackConversationClosed(customerId: string, order: Order): Promise<void> {
    try {
      await this.repo.create(
        MetricRecord.conversationClosed(customerId, order.id, order.total, order.getItemCount()),
      )
      this.logger.debug('conversation closed tracked', { customerId, orderId: order.id })
    } catch (error) {
      this.logger.error('failed to track conversation closed', error)
    }
  }

  async trackConversationAbandoned(customerId: string, context: AbandonContext): Promise<void> {
    try {
      await this.repo.create(MetricRecord.conversationAbandoned(customerId, context))
      this.logger.debug('conversation abandoned tracked', { customerId })
    } catch (error) {
      this.logger.error('failed to track conversation abandoned', error)
    }
  }

  async trackConversationWithHuman(customerId: string, adminPhone: string, reason?: string): Promise<void> {
    try {
      await this.repo.create(MetricRecord.conversationWithHuman(customerId, adminPhone, reason))
      this.logger.debug('conversation with human tracked', { customerId, adminPhone })
    } catch (error) {
      this.logger.error('failed to track conversation with human', error)
    }
  }

  async trackOrderCreated(customerId: string, order: Order): Promise<void> {
    try {
      await this.repo.create(
        MetricRecord.orderCreated(
          customerId,
          order.id,
          order.total,
          order.getItemCount(),
          order.serviceMode,
        ),
      )
      this.logger.debug('order created tracked', { customerId, orderId: order.id })
    } catch (error) {
      this.logger.error('failed to track order created', error)
    }
  }

  async trackPaymentCompleted(orderId: string, amount: Money, customerId: string, provider: string): Promise<void> {
    try {
      await this.repo.create(MetricRecord.paymentCompleted(orderId, amount, customerId, provider))
      this.logger.debug('payment completed tracked', { orderId, amount, customerId })
    } catch (error) {
      this.logger.error('failed to track payment completed', error)
    }
  }
}
