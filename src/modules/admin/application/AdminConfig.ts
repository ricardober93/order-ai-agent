import { singleton, Env } from '@wabot-dev/framework'
import { ValidationError } from '../../shared/errors.ts'
import { PhoneNumber } from '../../shared/types.ts'

export function normalizeAdminPhoneNumber(input: string): string | undefined {
  const trimmed = input.trim()
  if (!trimmed) {
    return undefined
  }

  const cleaned = trimmed.split('@')[0].trim()
  if (!cleaned) {
    return undefined
  }

  try {
    return PhoneNumber.fromWhatsAppFormat(cleaned)
  } catch {
    return undefined
  }
}

export function parseAdminPhoneNumbers(raw: string): string[] {
  const invalidEntries: string[] = []
  const parsed = raw
    .split(',')
    .map((entry) => {
      const normalized = normalizeAdminPhoneNumber(entry)
      if (!normalized && entry.trim()) {
        invalidEntries.push(entry.trim())
      }
      return normalized
    })
    .filter((entry): entry is string => Boolean(entry))

  if (invalidEntries.length > 0) {
    throw new ValidationError(
      `Invalid ADMIN_PHONE_NUMBERS entries: ${invalidEntries.join(', ')}`,
    )
  }

  return parsed
}

@singleton()
export class AdminConfig {
  readonly prefix = '@admin'
  readonly allowedPhones: Set<string>

  constructor(private readonly env: Env) {
    const raw = this.env.requireString('ADMIN_PHONE_NUMBERS', { default: '' })
    this.allowedPhones = new Set(parseAdminPhoneNumbers(raw))
  }

  hasAdmins(): boolean {
    return this.allowedPhones.size > 0
  }
}
