import { ValidationError } from '../../shared/errors.ts'

export const MEDIA_STORAGE_PROVIDER = {
  LOCAL: 'local',
  SUPABASE: 'supabase',
} as const

export type MediaStorageProviderName =
  (typeof MEDIA_STORAGE_PROVIDER)[keyof typeof MEDIA_STORAGE_PROVIDER]

export function parseMediaStorageProvider(value: string): MediaStorageProviderName {
  const normalized = value.trim().toLowerCase()
  if (
    normalized === MEDIA_STORAGE_PROVIDER.LOCAL ||
    normalized === MEDIA_STORAGE_PROVIDER.SUPABASE
  ) {
    return normalized
  }

  throw new ValidationError(
    `Invalid MEDIA_STORAGE_PROVIDER "${value}". Use "${MEDIA_STORAGE_PROVIDER.LOCAL}" or "${MEDIA_STORAGE_PROVIDER.SUPABASE}".`,
  )
}
