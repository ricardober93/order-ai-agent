import { cron, Logger } from '@wabot-dev/framework'
import { MetricRepository } from '../repositories/MetricRepository.ts'
import { MetricsCollector } from '../services/MetricsCollector.ts'
import { METRIC_TYPE } from '../types/MetricTypes.ts'

const INACTIVITY_THRESHOLD_MINUTES = parseInt(
  process.env.METRICS_INACTIVITY_THRESHOLD_MINUTES || '15',
  10,
)

const CRON_EXPRESSION = `*/${Math.max(1, Math.floor(INACTIVITY_THRESHOLD_MINUTES / 3))} * * * *`

@cron({ name: 'conversation-inactivity-check', cron: CRON_EXPRESSION })
export class ConversationInactivityCron {
  private logger = new Logger('metrics:inactivity-cron')

  constructor(
    private metricsRepo: MetricRepository,
    private collector: MetricsCollector,
  ) {}

  async handle() {
    try {
      const now = new Date()
      const twoHoursAgo = new Date(now.getTime() - 2 * 60 * 60 * 1000)
      const thresholdAgo = new Date(now.getTime() - INACTIVITY_THRESHOLD_MINUTES * 60 * 1000)

      // Get all distinct customers with activity in last 2 hours
      const allRecent = await this.metricsRepo.findByPeriod('today')
      const recentCustomers = allRecent.filter(
        (r) => r.timestamp >= twoHoursAgo && r.customerId,
      )

      // Group by customer
      const byCustomer = new Map<string, typeof recentCustomers>()
      for (const record of recentCustomers) {
        const key = record.customerId
        const existing = byCustomer.get(key) || []
        existing.push(record)
        byCustomer.set(key, existing)
      }

      let abandonedCount = 0

      for (const [customerId, records] of byCustomer) {
        const latest = records[records.length - 1]
        if (latest.timestamp < thresholdAgo) {
          // Check if already abandoned in this window
          const alreadyAbandoned = records.some(
            (r) =>
              r.metricType === METRIC_TYPE.CONVERSATION_ABANDONED &&
              r.timestamp >= thresholdAgo,
          )

          // Check if they completed an order
          const hasOrder = records.some(
            (r) =>
              r.metricType === METRIC_TYPE.ORDER_CREATED ||
              r.metricType === METRIC_TYPE.CONVERSATION_CLOSED,
          )

          if (!alreadyAbandoned && !hasOrder) {
            await this.collector.trackConversationAbandoned(customerId, {
              lastActivityAt: latest.timestamp.toISOString(),
              lastState: String(latest.metadata.lastState ?? latest.metricType),
              cartValue: latest.metadata.total
                ? (latest.metadata.total as number)
                : undefined,
            })
            abandonedCount++
            this.logger.debug('conversation marked abandoned', { customerId })
          }
        }
      }

      if (abandonedCount > 0) {
        this.logger.info('abandoned conversations detected', { count: abandonedCount })
      }
    } catch (error) {
      this.logger.error('inactivity check failed', error)
    }
  }
}
