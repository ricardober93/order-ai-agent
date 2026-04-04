import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm, access } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { FileSystemStorageProvider } from '../../../src/modules/media/infrastructure/FileSystemStorageProvider.ts'
import { MediaConfig } from '../../../src/modules/media/application/MediaConfig.ts'

function buildConfig(storageDir: string) {
  return {
    storageProvider: 'local',
    storageDir,
    publicBaseUrl: 'http://localhost:3000/media',
    maxFileSizeBytes: 1024 * 1024,
    allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
  } as MediaConfig
}

test('media filesystem provider: save and delete contract', async () => {
  const storageDir = await mkdtemp(join(tmpdir(), 'media-fs-'))
  const provider = new FileSystemStorageProvider(buildConfig(storageDir))
  const relativePath = 'products/prod-1/foto.jpg'
  const content = Buffer.from('fake-image-data')

  await provider.save(relativePath, content)

  const savedPath = join(storageDir, relativePath)
  const saved = await readFile(savedPath)
  assert.equal(saved.toString('utf8'), 'fake-image-data')

  await provider.delete(relativePath)
  await assert.rejects(() => access(savedPath))

  await rm(storageDir, { recursive: true, force: true })
})
