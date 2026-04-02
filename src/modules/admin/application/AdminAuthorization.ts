import { singleton } from '@wabot-dev/framework'
import { AdminConfig, normalizeAdminPhoneNumber } from './AdminConfig.ts'

@singleton()
export class AdminAuthorization {
  constructor(private readonly config: AdminConfig) {}

  isAdmin(senderId?: string): boolean {
    if (!senderId || !this.config.hasAdmins()) {
      return false
    }

    const normalized = normalizeAdminPhoneNumber(senderId)
    if (!normalized) {
      return false
    }

    return this.config.allowedPhones.has(normalized)
  }

  hasAdminsConfigured(): boolean {
    return this.config.hasAdmins()
  }
}
