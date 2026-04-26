import { singleton } from '@wabot-dev/framework'
import { BusinessHoursError } from '../../shared/errors.ts'
import { ScheduleService } from '../services/ScheduleService.ts'

@singleton()
export class BusinessHoursGuard {
  constructor(private readonly scheduleService: ScheduleService) {}

  async assertCanSell(date: Date = new Date()): Promise<void> {
    await this.scheduleService.assertBusinessOpen(date)
  }

  formatClosedMessage(error: BusinessHoursError): string {
    const nextOpenTime = error.nextOpenTime
      ? new Intl.DateTimeFormat('es-CO', {
          dateStyle: 'full',
          timeStyle: 'short',
        }).format(error.nextOpenTime)
      : undefined

    if (nextOpenTime) {
      return [
        'En este momento estamos cerrados.',
        `Volvemos a atender el ${nextOpenTime}.`,
        'Si quieres, puedes escribirnos de nuevo cuando abramos.',
      ].join(' ')
    }

    return [
      'En este momento estamos cerrados.',
      'Escríbenos de nuevo cuando abramos para continuar con tu pedido.',
    ].join(' ')
  }
}
