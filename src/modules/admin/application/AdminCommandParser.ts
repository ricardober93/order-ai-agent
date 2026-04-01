export interface AdminCommandParseResult {
  prefix: string
  command: string
  args: string[]
}

export function isAdminCommand(text: string | undefined, prefix: string = '@admin'): boolean {
  return Boolean(parseAdminCommand(text, prefix))
}

export function parseAdminCommand(
  text: string | undefined,
  prefix: string = '@admin',
): AdminCommandParseResult | undefined {
  const trimmed = text?.trim()
  if (!trimmed) {
    return undefined
  }

  const normalizedPrefix = prefix.trim().toLowerCase()
  if (!normalizedPrefix || !trimmed.toLowerCase().startsWith(normalizedPrefix)) {
    return undefined
  }

  const nextChar = trimmed.charAt(prefix.length)
  if (trimmed.length > prefix.length && nextChar && !/\s/.test(nextChar)) {
    return undefined
  }

  const commandText = trimmed.slice(prefix.length).trim()
  if (!commandText) {
    return {
      prefix,
      command: 'help',
      args: [],
    }
  }

  const [command, ...args] = commandText.split(/\s+/)
  return {
    prefix,
    command: command.toLowerCase(),
    args,
  }
}
