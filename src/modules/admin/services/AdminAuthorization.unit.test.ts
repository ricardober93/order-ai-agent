import test from 'node:test'
import assert from 'node:assert/strict'
import { AdminAuthorization } from './AdminAuthorization.ts'
import { AdminConfig } from '../config/AdminConfig.ts'
import { normalizeAdminPhoneNumber, parseAdminPhoneNumbers } from '../config/AdminConfig.ts'
import { ValidationError } from '../../shared/errors.ts'

function buildConfig(rawPhones: string) {
  return new AdminConfig({
    requireString: (_name: string, options?: { default?: string }) => rawPhones || options?.default || '',
  } as never)
}

test('AdminAuthorization: parses and normalizes multiple phone numbers', async () => {
  assert.deepEqual(parseAdminPhoneNumbers('+573001112233, 573004445566, +57 300 777 8888'), [
    '+573001112233',
    '+573004445566',
    '+573007778888',
  ])
  assert.equal(normalizeAdminPhoneNumber(' 573001112233@c.us '), '+573001112233')
})

test('AdminAuthorization: authorizes only configured numbers', async () => {
  const authorization = new AdminAuthorization(buildConfig('+573001112233,+573004445566'))

  assert.equal(authorization.hasAdminsConfigured(), true)
  assert.equal(authorization.isAdmin('+573001112233'), true)
  assert.equal(authorization.isAdmin('573004445566@s.whatsapp.net'), true)
  assert.equal(authorization.isAdmin('+573009999999'), false)
})

test('AdminAuthorization: returns false when no admins are configured', async () => {
  const authorization = new AdminAuthorization(buildConfig(''))

  assert.equal(authorization.hasAdminsConfigured(), false)
  assert.equal(authorization.isAdmin('+573001112233'), false)
})

test('AdminAuthorization: rejects invalid phone entries in config', async () => {
  assert.throws(() => parseAdminPhoneNumbers('+573001112233,not-a-phone'), ValidationError)
})
