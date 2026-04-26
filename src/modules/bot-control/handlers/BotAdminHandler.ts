import { singleton } from '@wabot-dev/framework'
import { ValidationError } from '../../shared/errors.ts'
import type { BotControlService } from '../services/BotControlService.ts'
import {
  buildBotStatusMessage,
  buildBotEnabledMessage,
  buildBotDisabledMessage,
  buildBotUnknownSubcommandMessage,
} from '../formatters/BotControlMessageFormatter.ts'

@singleton()
export class BotAdminHandler {
  constructor(private readonly controlService: BotControlService) {}

  async handle(args: string[], senderId?: string): Promise<string> {
    const subcommand = args[0]?.toLowerCase()

    if (!senderId) {
      throw new ValidationError('No se pudo identificar al administrador')
    }

    if (!subcommand) {
      const status = await this.controlService.getStatus()
      return buildBotStatusMessage(status)
    }

    if (subcommand === 'on') {
      const result = await this.controlService.enable(senderId)
      return buildBotEnabledMessage(result)
    }

    if (subcommand === 'off') {
      const result = await this.controlService.disable(senderId)
      return buildBotDisabledMessage(result)
    }

    return buildBotUnknownSubcommandMessage()
  }
}
