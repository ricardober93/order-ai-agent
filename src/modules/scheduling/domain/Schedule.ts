import { Entity, type IEntityData } from '@wabot-dev/framework'
import { ValidationError } from '../../shared/errors.ts'

export const WEEK_DAYS = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
] as const

export type DayOfWeek = (typeof WEEK_DAYS)[number]

export interface ScheduleWindowData {
  open: string
  close: string
}

export interface ScheduleWeekData {
  monday?: ScheduleWindowData[]
  tuesday?: ScheduleWindowData[]
  wednesday?: ScheduleWindowData[]
  thursday?: ScheduleWindowData[]
  friday?: ScheduleWindowData[]
  saturday?: ScheduleWindowData[]
  sunday?: ScheduleWindowData[]
}

export interface IScheduleData extends IEntityData {
  _type?: 'business_hours'
  key: string
  timezone: string
  enabled: boolean
  weeklyHours: ScheduleWeekData
}

type ZonedParts = {
  year: number
  month: number
  day: number
  weekday: DayOfWeek
  hour: number
  minute: number
}

const DAY_MS = 24 * 60 * 60 * 1000

export class Schedule extends Entity<IScheduleData> {
  get key(): string {
    return this.data.key
  }

  get timezone(): string {
    return this.data.timezone
  }

  get enabled(): boolean {
    return this.data.enabled
  }

  get weeklyHours(): ScheduleWeekData {
    return this.data.weeklyHours
  }

  toData(): IScheduleData {
    return {
      ...this.data,
      weeklyHours: cloneWeeklyHours(this.data.weeklyHours),
    }
  }

  validate(): void {
    if (!this.data.key.trim()) {
      throw new ValidationError('Schedule key is required')
    }

    assertTimezone(this.data.timezone)

    for (const day of WEEK_DAYS) {
      const windows = this.data.weeklyHours[day] || []
      const normalized = windows.map((window) => normalizeWindow(window, day))
      normalized.sort((a, b) => a.openMinutes - b.openMinutes)

      for (let index = 0; index < normalized.length; index += 1) {
        const current = normalized[index]
        if (current.openMinutes >= current.closeMinutes) {
          throw new ValidationError(
            `Schedule window for ${day} must open before it closes`,
          )
        }

        const next = normalized[index + 1]
        if (next && current.closeMinutes > next.openMinutes) {
          throw new ValidationError(`Schedule windows for ${day} overlap`)
        }
      }
    }
  }

  isOpenAt(date: Date = new Date()): boolean {
    if (!this.data.enabled) {
      return false
    }

    const current = getZonedParts(date, this.data.timezone)
    const windows = this.data.weeklyHours[current.weekday] || []
    const minuteOfDay = current.hour * 60 + current.minute

    return windows.some((window) => {
      const normalized = normalizeWindow(window, current.weekday)
      return minuteOfDay >= normalized.openMinutes && minuteOfDay < normalized.closeMinutes
    })
  }

  getNextOpenTime(date: Date = new Date()): Date | undefined {
    if (!this.data.enabled) {
      return undefined
    }

    const current = getZonedParts(date, this.data.timezone)
    const currentMinuteOfDay = current.hour * 60 + current.minute

    for (let offset = 0; offset < 8; offset += 1) {
      const future = getZonedParts(new Date(date.getTime() + offset * DAY_MS), this.data.timezone)
      const windows = this.data.weeklyHours[future.weekday] || []
      const orderedWindows = windows
        .map((window) => normalizeWindow(window, future.weekday))
        .sort((a, b) => a.openMinutes - b.openMinutes)

      for (const window of orderedWindows) {
        if (offset === 0 && window.openMinutes <= currentMinuteOfDay) {
          continue
        }

        return zonedLocalToUtc(this.data.timezone, future.year, future.month, future.day, window.openMinutes)
      }
    }

    return undefined
  }
}

export function buildDefaultSchedule(timezone = 'America/Bogota'): Schedule {
  const weeklyHours: ScheduleWeekData = {
    monday: [{ open: '00:00', close: '23:59' }],
    tuesday: [{ open: '00:00', close: '23:59' }],
    wednesday: [{ open: '00:00', close: '23:59' }],
    thursday: [{ open: '00:00', close: '23:59' }],
    friday: [{ open: '00:00', close: '23:59' }],
    saturday: [{ open: '00:00', close: '23:59' }],
    sunday: [{ open: '00:00', close: '23:59' }],
  }

  const schedule = new Schedule({
    _type: 'business_hours',
    key: 'current',
    timezone,
    enabled: true,
    weeklyHours,
  })

  return schedule
}

export function isValidTimezone(timezone: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: timezone })
    return true
  } catch {
    return false
  }
}

function assertTimezone(timezone: string): void {
  if (!isValidTimezone(timezone)) {
    throw new ValidationError(`Invalid timezone: ${timezone}`)
  }
}

function normalizeWindow(window: ScheduleWindowData, day: DayOfWeek): {
  openMinutes: number
  closeMinutes: number
} {
  const openMinutes = parseTimeToMinutes(window.open, `${day} open`)
  const closeMinutes = parseTimeToMinutes(window.close, `${day} close`)
  return { openMinutes, closeMinutes }
}

function parseTimeToMinutes(value: string, label: string): number {
  const match = /^([0-2]\d):([0-5]\d)$/.exec(value)
  if (!match) {
    throw new ValidationError(`${label} must use HH:MM format`)
  }

  const hours = Number.parseInt(match[1], 10)
  const minutes = Number.parseInt(match[2], 10)

  if (hours > 23) {
    throw new ValidationError(`${label} hour must be between 00 and 23`)
  }

  return hours * 60 + minutes
}

function getZonedParts(date: Date, timeZone: string): ZonedParts {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    weekday: 'long',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })

  const parts = formatter.formatToParts(date)
  const lookup = new Map(parts.map((part) => [part.type, part.value]))

  const weekday = lookup.get('weekday')?.toLowerCase()
  if (!weekday || !WEEK_DAYS.includes(weekday as DayOfWeek)) {
    throw new ValidationError(`Unsupported weekday value from timezone ${timeZone}`)
  }

  return {
    year: Number.parseInt(lookup.get('year') || '0', 10),
    month: Number.parseInt(lookup.get('month') || '0', 10),
    day: Number.parseInt(lookup.get('day') || '0', 10),
    weekday: weekday as DayOfWeek,
    hour: Number.parseInt(lookup.get('hour') || '0', 10),
    minute: Number.parseInt(lookup.get('minute') || '0', 10),
  }
}

function zonedLocalToUtc(
  timeZone: string,
  year: number,
  month: number,
  day: number,
  minuteOfDay: number,
): Date {
  const hour = Math.floor(minuteOfDay / 60)
  const minute = minuteOfDay % 60
  let utcTime = Date.UTC(year, month - 1, day, hour, minute, 0, 0)

  for (let iteration = 0; iteration < 4; iteration += 1) {
    const actual = getZonedParts(new Date(utcTime), timeZone)
    const desiredMinutes = Date.UTC(year, month - 1, day, hour, minute, 0, 0)
    const actualMinutes = Date.UTC(
      actual.year,
      actual.month - 1,
      actual.day,
      actual.hour,
      actual.minute,
      0,
      0,
    )
    const deltaMinutes = Math.round((actualMinutes - desiredMinutes) / 60000)

    if (deltaMinutes === 0) {
      break
    }

    utcTime -= deltaMinutes * 60000
  }

  return new Date(utcTime)
}

function cloneWeeklyHours(weeklyHours: ScheduleWeekData): ScheduleWeekData {
  const clone: ScheduleWeekData = {}

  for (const day of WEEK_DAYS) {
    const windows = weeklyHours[day]
    if (windows) {
      clone[day] = windows.map((window) => ({ ...window }))
    }
  }

  return clone
}
