import test from 'node:test'
import assert from 'node:assert/strict'
import { isAdminCommand, parseAdminCommand } from './AdminCommandParser.ts'

test('AdminCommandParser: recognizes admin commands with a real separator', async () => {
  assert.equal(isAdminCommand('@admin help'), true)
  assert.equal(isAdminCommand('@ADMIN   products'), true)
  assert.equal(isAdminCommand('@admin'), true)
  assert.equal(isAdminCommand('@adminhelp'), false)
  assert.equal(isAdminCommand('hello'), false)
})

test('AdminCommandParser: parses commands and arguments', async () => {
  assert.deepEqual(parseAdminCommand('@admin'), {
    prefix: '@admin',
    command: 'help',
    args: [],
  })

  assert.deepEqual(parseAdminCommand('@admin update-price prod-1 --price=12500'), {
    prefix: '@admin',
    command: 'update-price',
    args: ['prod-1', '--price=12500'],
  })

  assert.equal(parseAdminCommand('@adminhelp'), undefined)
})
