import { singleton, Env } from '@wabot-dev/framework'
import { ValidationError } from '../../shared/errors.ts'

@singleton()
export class SupabaseMediaConfig {
  readonly url: string
  readonly serviceRoleKey: string
  readonly bucketName: string

  constructor(private readonly env: Env) {
    this.url = this.requireTrimmedString('SUPABASE_URL')
    this.serviceRoleKey = this.requireTrimmedString('SUPABASE_SERVICE_ROLE_KEY')
    this.bucketName = this.requireTrimmedString('SUPABASE_BUCKET_NAME')
  }

  private requireTrimmedString(key: string): string {
    const value = this.env.requireString(key, { default: '' }).trim()
    if (!value) {
      throw new ValidationError(`${key} is required for Supabase media storage`)
    }
    return value
  }
}
