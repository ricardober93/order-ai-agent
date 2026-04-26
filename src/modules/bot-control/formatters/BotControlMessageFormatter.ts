import type { BotControlStatus } from '../services/BotControlService.ts'

export function buildBotStatusMessage(status: BotControlStatus): string {
  const state = status.enabled ? 'ACTIVO' : 'PAUSADO'
  const lines = [`Estado del bot: ${state}`]

  if (status.updatedBy && status.updatedAt) {
    const localeDate = new Intl.DateTimeFormat('es-CO', {
      dateStyle: 'short',
      timeStyle: 'short',
    }).format(status.updatedAt)
    lines.push(`Último cambio: ${localeDate} por ${status.updatedBy}`)
  }

  return lines.join('\n')
}

export function buildBotEnabledMessage(status: BotControlStatus): string {
  const lines = ['Bot ACTIVADO.']

  if (status.updatedBy && status.updatedAt) {
    const localeDate = new Intl.DateTimeFormat('es-CO', {
      dateStyle: 'short',
      timeStyle: 'short',
    }).format(status.updatedAt)
    lines.push(`Registrado: ${localeDate} por ${status.updatedBy}`)
  }

  return lines.join('\n')
}

export function buildBotDisabledMessage(status: BotControlStatus): string {
  const lines = ['Bot PAUSADO.']

  if (status.updatedBy && status.updatedAt) {
    const localeDate = new Intl.DateTimeFormat('es-CO', {
      dateStyle: 'short',
      timeStyle: 'short',
    }).format(status.updatedAt)
    lines.push(`Registrado: ${localeDate} por ${status.updatedBy}`)
  }

  return lines.join('\n')
}

export function buildBotUnknownSubcommandMessage(): string {
  return [
    'Comando no reconocido.',
    'Usa `@admin bot` para ver el estado, `@admin bot on` para activar o `@admin bot off` para pausar.',
  ].join(' ')
}
