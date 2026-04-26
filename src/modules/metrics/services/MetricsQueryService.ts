import { injectable } from '@wabot-dev/framework'
import type { MetricSummary, TimePeriod } from '../types/MetricTypes.ts'
import { MetricsFormatter } from '../formatters/MetricsFormatter.ts'
import type { MetricRepository } from '../repositories/MetricRepository.ts'

@injectable()
export class MetricsQueryService {
  constructor(private repo: MetricRepository) {}

  async getSummary(period: TimePeriod): Promise<MetricSummary> {
    const agg = await this.repo.getAggregation(period)

    const totalClosed = agg.totalClosed
    const totalAbandoned = agg.totalAbandoned
    const totalOrders = agg.totalOrders
    const totalPayments = agg.totalPayments
    const revenue = agg.totalRevenue

    const ticketAverage = totalOrders > 0 ? Math.round(revenue / totalOrders) : 0
    const conversionRate =
      totalClosed + totalAbandoned > 0 ? totalClosed / (totalClosed + totalAbandoned) : 0

    return {
      period,
      label: MetricsFormatter.periodLabel(period),
      totalClosed,
      totalAbandoned,
      totalWithHuman: agg.totalWithHuman,
      totalOrders,
      totalPayments,
      revenue,
      ticketAverage,
      conversionRate,
    }
  }
}
