import { singleton } from '@wabot-dev/framework'
import {
  BotControlConfig,
  buildDefaultBotControlConfig,
} from '../domain/BotControlConfig.ts'
import type { BotControlRepositoryPort } from '../infrastructure/BotControlRepository.ts'

export interface BotControlStatus {
  enabled: boolean
  updatedBy?: string
  updatedAt?: Date
}

@singleton()
export class BotControlService {
  constructor(private readonly repository: BotControlRepositoryPort) {}

  async getStatus(): Promise<BotControlStatus> {
    const current = await this.repository.findCurrent()
    if (!current) {
      return { enabled: true }
    }

    return {
      enabled: current.enabled,
      updatedBy: current.updatedBy,
      updatedAt: current.updatedAt,
    }
  }

  async isEnabled(): Promise<boolean> {
    const current = await this.repository.findCurrent()
    return current?.enabled ?? true
  }

  async enable(updatedBy: string): Promise<BotControlStatus> {
    const current = await this.repository.findCurrent()
    const config = current
      ? current.toggle(true, updatedBy)
      : buildDefaultBotControlConfig().toggle(true, updatedBy)

    await this.repository.saveCurrent(config)
    return {
      enabled: config.enabled,
      updatedBy: config.updatedBy,
      updatedAt: config.updatedAt,
    }
  }

  async disable(updatedBy: string): Promise<BotControlStatus> {
    const current = await this.repository.findCurrent()
    const config = current
      ? current.toggle(false, updatedBy)
      : buildDefaultBotControlConfig().toggle(false, updatedBy)

    await this.repository.saveCurrent(config)
    return {
      enabled: config.enabled,
      updatedBy: config.updatedBy,
      updatedAt: config.updatedAt,
    }
  }
}
