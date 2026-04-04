import { singleton, Env } from '@wabot-dev/framework'
import { ValidationError } from '../../shared/errors.ts'
import {
  MEDIA_STORAGE_PROVIDER,
  parseMediaStorageProvider,
  type MediaStorageProviderName,
} from './MediaStorageProvider.ts'

export interface MediaRuntimeConfig {
  storageProvider: MediaStorageProviderName
  storageDir: string
  publicBaseUrl: string
  maxFileSizeBytes: number
  allowedMimeTypes: string[]
}

@singleton()
export class MediaConfig implements MediaRuntimeConfig {
  readonly storageProvider: MediaStorageProviderName
  readonly storageDir: string
  readonly publicBaseUrl: string
  readonly maxFileSizeBytes: number
  readonly allowedMimeTypes: string[]

  constructor(private readonly env: Env) {
    this.storageProvider = parseMediaStorageProvider(
      this.env.requireString('MEDIA_STORAGE_PROVIDER', { default: MEDIA_STORAGE_PROVIDER.LOCAL }),
    )
    this.storageDir = this.env.requireString('MEDIA_STORAGE_DIR', { default: 'uploads/media' })
    this.publicBaseUrl = this.env.requireString('MEDIA_PUBLIC_BASE_URL', {
      default: 'http://localhost:3000/media',
    })
    this.maxFileSizeBytes = this.parseNumber(
      this.env.requireString('MEDIA_MAX_FILE_SIZE_BYTES', { default: '5242880' }),
      'MEDIA_MAX_FILE_SIZE_BYTES',
    )
    this.allowedMimeTypes = this.env
      .requireString('MEDIA_ALLOWED_MIME_TYPES', { default: 'image/jpeg,image/png,image/webp' })
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean)
  }

  private parseNumber(value: string, key: string): number {
    const parsed = Number.parseInt(value, 10)
    if (!Number.isFinite(parsed) || parsed <= 0) {
      throw new ValidationError(`${key} must be a positive integer`)
    }
    return parsed
  }
}
