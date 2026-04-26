import test from 'node:test'
import assert from 'node:assert/strict'
import { ImageService } from './ImageService.ts'
import { ValidationError } from '../../shared/errors.ts'
import { MediaConfig } from '../config/MediaConfig.ts'

function buildConfig(): MediaConfig {
  return {
    storageDir: '/tmp/media',
    publicBaseUrl: 'http://localhost:3000/media',
    maxFileSizeBytes: 1024 * 1024,
    allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
  } as MediaConfig
}

function buildService() {
  const writes: Array<{ path: string; content: Buffer }> = []
  const deletes: string[] = []
  const storage = {
    save: async (relativePath: string, content: Buffer) => {
      writes.push({ path: relativePath, content })
    },
    delete: async (relativePath: string) => {
      deletes.push(relativePath)
    },
  }

  return {
    service: new ImageService(storage as never, buildConfig()),
    writes,
    deletes,
  }
}

test('ImageService: uploads and replaces product images', async () => {
  const { service, writes, deletes } = buildService()

  const uploaded = await service.uploadProductImage('prod-1', {
    filename: 'foto.jpg',
    mimeType: 'image/jpeg',
    buffer: Buffer.from('fake-image-data'),
  })

  assert.equal(writes.length, 1)
  assert.match(uploaded.publicUrl, /http:\/\/localhost:3000\/media\/products\/prod-1\//)

  const replaced = await service.replaceProductImage(
    'prod-1',
    {
      filename: 'foto-2.png',
      mimeType: 'image/png',
      buffer: Buffer.from('new-image-data'),
    },
    uploaded.publicUrl,
  )

  assert.equal(writes.length, 2)
  assert.equal(deletes.length, 1)
  assert.equal(deletes[0], uploaded.relativePath)
  assert.match(replaced.publicUrl, /http:\/\/localhost:3000\/media\/products\/prod-1\//)
})

test('ImageService: rejects unsupported files', () => {
  const { service } = buildService()

  assert.throws(
    () =>
      service.validateImage({
        filename: 'bad.gif',
        mimeType: 'image/gif',
        buffer: Buffer.from('gif'),
      }),
    ValidationError,
  )
})
