import test from 'node:test'
import assert from 'node:assert/strict'
import { MediaConfig } from './MediaConfig.ts'
import { MEDIA_STORAGE_PROVIDER } from './MediaStorageProvider.ts'

function buildEnv(overrides: Record<string, string | undefined> = {}) {
  return {
    requireString(key: string, options?: { default?: string }) {
      const value = overrides[key] ?? options?.default
      if (value === undefined) {
        throw new Error(`Missing env: ${key}`)
      }
      return value
    },
  }
}

test('MediaConfig: defaults to local filesystem storage', () => {
  const config = new MediaConfig(buildEnv() as never)

  assert.equal(config.storageProvider, MEDIA_STORAGE_PROVIDER.LOCAL)
  assert.equal(config.storageDir, 'uploads/media')
  assert.equal(config.publicBaseUrl, 'http://localhost:3000/media')
})

test('MediaConfig: accepts Supabase storage provider', () => {
  const config = new MediaConfig(
    buildEnv({
      MEDIA_STORAGE_PROVIDER: MEDIA_STORAGE_PROVIDER.SUPABASE,
    }) as never,
  )

  assert.equal(config.storageProvider, MEDIA_STORAGE_PROVIDER.SUPABASE)
})
