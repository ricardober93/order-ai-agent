import { singleton } from '@wabot-dev/framework'
import { BusinessHoursError } from '../../shared/errors.ts'
import { buildDefaultSchedule, Schedule } from '../domain/Schedule.ts'
import type { ScheduleRepositoryPort } from '../infrastructure/ScheduleRepository.ts'

export interface BusinessHoursPort {
  assertBusinessOpen(date?: Date): Promise<void>
  getNextOpenTime(date?: Date): Promise<Date | undefined>
  isOpen(date?: Date): Promise<boolean>
  getCurrentSchedule(): Promise<Schedule | undefined>
}

@singleton()
export class ScheduleService implements BusinessHoursPort {
  constructor(private readonly scheduleRepo: ScheduleRepositoryPort) {}

  async getCurrentSchedule(): Promise<Schedule | undefined> {
    return this.scheduleRepo.findCurrent()
  }

  async saveCurrentSchedule(schedule: Schedule): Promise<void> {
    await this.scheduleRepo.saveCurrent(schedule)
  }

  async isOpen(date: Date = new Date()): Promise<boolean> {
    const schedule = await this.getCurrentSchedule()
    if (!schedule) {
      return true
    }

    return schedule.isOpenAt(date)
  }

  async getNextOpenTime(date: Date = new Date()): Promise<Date | undefined> {
    const schedule = await this.getCurrentSchedule()
    if (!schedule) {
      return undefined
    }

    return schedule.getNextOpenTime(date)
  }

  async assertBusinessOpen(date: Date = new Date()): Promise<void> {
    const schedule = await this.getCurrentSchedule()
    if (!schedule) {
      return
    }

    if (schedule.isOpenAt(date)) {
      return
    }

    throw new BusinessHoursError('Business is currently closed', schedule.getNextOpenTime(date))
  }

  async seedDefaultSchedule(timezone = 'America/Bogota'): Promise<void> {
    const current = await this.getCurrentSchedule()
    if (current) {
      return
    }

    await this.saveCurrentSchedule(buildDefaultSchedule(timezone))
  }
}
