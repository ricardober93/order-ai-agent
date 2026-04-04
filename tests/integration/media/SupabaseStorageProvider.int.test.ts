import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'
import { SupabaseMediaConfig } from '../../../src/modules/media/application/SupabaseMediaConfig.ts'
import { SupabaseStorageProvider } from '../../../src/modules/media/infrastructure/SupabaseStorageProvider.ts'

function hasSupabaseEnv(): boolean {
  return Boolean(
    process.env.SUPABASE_URL?.trim() &&
      process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() &&
      process.env.SUPABASE_BUCKET_NAME?.trim(),
  )
}

test('media supabase provider: upload and delete contract', { skip: !hasSupabaseEnv() }, async () => {
  const config = new SupabaseMediaConfig({
    requireString(key: string) {
      const value = process.env[key]?.trim()
      if (!value) {
        throw new Error(`Missing env: ${key}`)
      }
      return value
    },
  } as never)

  const provider = new SupabaseStorageProvider(config)
  const client = createClient(config.url, config.serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
  const relativePath = `products/test-${randomUUID()}/foto.jpg`
  const content = Buffer.from('supabase-image-data')

  await provider.save(relativePath, content)

  const { data: publicUrlData } = client.storage.from(config.bucketName).getPublicUrl(relativePath)
  assert.ok(publicUrlData.publicUrl)

  const response = await fetch(publicUrlData.publicUrl)
  assert.equal(response.status, 200)

  await provider.delete(relativePath)

  const afterDelete = await client.storage.from(config.bucketName).exists(relativePath)
  assert.equal(afterDelete.data, false)
})
