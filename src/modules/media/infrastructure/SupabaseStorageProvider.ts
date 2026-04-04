import { singleton } from '@wabot-dev/framework'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { ExternalServiceError } from '../../shared/errors.ts'
import { SupabaseMediaConfig } from '../application/SupabaseMediaConfig.ts'
import { StorageProvider } from '../application/StorageProvider.ts'

@singleton()
export class SupabaseStorageProvider extends StorageProvider {
  private readonly client: SupabaseClient

  constructor(private readonly config: SupabaseMediaConfig) {
    super()
    this.client = createClient(this.config.url, this.config.serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    })
  }

  override async save(relativePath: string, content: Buffer): Promise<void> {
    const { error } = await this.client.storage.from(this.config.bucketName).upload(
      relativePath,
      content,
      {
        contentType: inferContentType(relativePath),
        upsert: true,
      },
    )

    if (error) {
      throw new ExternalServiceError('Supabase Storage', error.message, error)
    }
  }

  override async delete(relativePath: string): Promise<void> {
    const { error } = await this.client.storage.from(this.config.bucketName).remove([relativePath])

    if (error) {
      throw new ExternalServiceError('Supabase Storage', error.message, error)
    }
  }
}

function inferContentType(relativePath: string): string {
  const lower = relativePath.trim().toLowerCase()
  if (lower.endsWith('.png')) return 'image/png'
  if (lower.endsWith('.webp')) return 'image/webp'
  return 'image/jpeg'
}
