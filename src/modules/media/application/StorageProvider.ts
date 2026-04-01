export class StorageProvider {
  async save(_relativePath: string, _content: Buffer): Promise<void> {
    throw new Error('StorageProvider.save is not implemented')
  }

  async delete(_relativePath: string): Promise<void> {
    throw new Error('StorageProvider.delete is not implemented')
  }
}

export interface MediaFileInput {
  filename: string
  mimeType: string
  buffer: Buffer
}

export interface StoredMediaAsset {
  relativePath: string
  publicUrl: string
  filename: string
  mimeType: string
  size: number
}
