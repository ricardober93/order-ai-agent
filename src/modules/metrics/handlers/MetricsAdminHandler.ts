import { injectable } from '@wabot-dev/framework'
import { ValidationError } from '../../shared/errors.ts'
import type { MetricsQueryService } from '../services/MetricsQueryService.ts'
import { MetricsFormatter } from '../formatters/MetricsFormatter.ts'
import type { TimePeriod } from '../types/MetricTypes.ts'

@injectable()
export class MetricsAdminHandler {
  constructor(
    private queryService: MetricsQueryService,
    private formatter: MetricsFormatter,
  ) {}

  async handle(args: string[]): Promise<string> {
    const period = this.parsePeriod(args)
    const summary = await this.queryService.getSummary(period)
    return this.formatter.formatSummary(summary)
  }

  private parsePeriod(args: string[]): TimePeriod {
    if (args.length === 0) return 'today'

    const arg = args[0].toLowerCase()
    if (arg === 'today') return 'today'
    if (arg === 'yesterday') return 'yesterday'
    if (arg === 'week') return 'week'

    throw new ValidationError(
      `Período no válido: "${args[0]}". Usa: today, yesterday o week.\n\n${MetricsFormatter.helpMessage()}`,
    )
  }
}
