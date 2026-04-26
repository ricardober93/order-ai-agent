import { Entity, type IEntityData } from '@wabot-dev/framework'
import { ValidationError } from '../../shared/errors.ts'

export interface IBotControlConfigData extends IEntityData {
  _type: 'bot_control'
  key: string
  enabled: boolean
  updatedBy?: string
  updatedAt?: number
}

export class BotControlConfig extends Entity<IBotControlConfigData> {
  get key(): string {
    return this.data.key
  }

  get enabled(): boolean {
    return this.data.enabled
  }

  get updatedBy(): string | undefined {
    return this.data.updatedBy
  }

  get updatedAt(): Date | undefined {
    return this.data.updatedAt ? new Date(this.data.updatedAt) : undefined
  }

  toggle(enabled: boolean, updatedBy: string): BotControlConfig {
    return new BotControlConfig({
      ...this.toData(),
      enabled,
      updatedBy,
      updatedAt: Date.now(),
    })
  }

  toData(): IBotControlConfigData {
    return { ...this.data }
  }

  validate(): void {
    if (!this.data.key.trim()) {
      throw new ValidationError('BotControlConfig key is required')
    }
  }
}

export function buildDefaultBotControlConfig(): BotControlConfig {
  return new BotControlConfig({
    _type: 'bot_control',
    key: 'current',
    enabled: true,
  })
}
