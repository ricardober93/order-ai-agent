import { singleton } from '@wabot-dev/framework'
import type { BotControlService } from '../services/BotControlService.ts'

@singleton()
export class BotControlGuard {
  constructor(private readonly controlService: BotControlService) {}

  async isEnabled(): Promise<boolean> {
    return this.controlService.isEnabled()
  }

  async assertEnabled(): Promise<void> {
    const enabled = await this.isEnabled()
    if (!enabled) {
      throw new BotDisabledError()
    }
  }
}

export class BotDisabledError extends Error {
  constructor() {
    super('Bot is disabled')
    this.name = 'BotDisabledError'
  }
}
