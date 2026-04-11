import { injectable } from '@wabot-dev/framework'
import { Money } from '../../shared/types.ts'
import type { MetricSummary, TimePeriod } from '../domain/MetricTypes.ts'

@injectable()
export class MetricsFormatter {
  formatSummary(summary: MetricSummary): string {
    const lines = [
      `📊 Métricas ${summary.label}`,
      '',
      `Conversaciones cerradas:    ${summary.totalClosed} ✓`,
      `Conversaciones con humano:   ${summary.totalWithHuman} 🤝`,
      `Conversaciones abandonadas:  ${summary.totalAbandoned} ✗`,
      `Órdenes creadas:             ${summary.totalOrders} 📦`,
      `Pagos completados:           ${summary.totalPayments} 💰`,
      `Revenue total:               ${Money.format(summary.revenue)}`,
    ]

    if (summary.totalOrders > 0) {
      lines.push(`Ticket promedio:             ${Money.format(summary.ticketAverage)}`)
    }

    if (summary.totalClosed + summary.totalAbandoned > 0) {
      lines.push(
        `Tasa de conversión:          ${Math.round(summary.conversionRate * 100)}%`,
      )
    }

    return lines.join('\n')
  }

  formatEmpty(period: TimePeriod): string {
    const label = MetricsFormatter.periodLabel(period)
    return `📊 Métricas ${label}\n\nNo hay métricas registradas para este período.`
  }

  static periodLabel(period: TimePeriod): string {
    const now = new Date()
    const locale = 'es-CO'

    if (period === 'today') {
      return `de Hoy (${now.toLocaleDateString(locale, { day: 'numeric', month: 'short' })})`
    }
    if (period === 'yesterday') {
      const yesterday = new Date(now)
      yesterday.setDate(yesterday.getDate() - 1)
      return `de Ayer (${yesterday.toLocaleDateString(locale, { day: 'numeric', month: 'short' })})`
    }
    const weekAgo = new Date(now)
    weekAgo.setDate(weekAgo.getDate() - 7)
    return `de la Semana (${weekAgo.toLocaleDateString(locale, { day: 'numeric', month: 'short' })} - ${now.toLocaleDateString(locale, { day: 'numeric', month: 'short' })})`
  }

  static helpMessage(): string {
    return `Comandos de métricas:
  @admin metrics             - Métricas de hoy
  @admin metrics today       - Métricas de hoy
  @admin metrics yesterday   - Métricas de ayer
  @admin metrics week        - Métricas de los últimos 7 días`
  }
}
