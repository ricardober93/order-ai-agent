import crypto from 'node:crypto'
import path from 'node:path'
import { singleton } from '@wabot-dev/framework'
import { ValidationError } from '../../shared/errors.ts'
import { MediaConfig } from '../config/MediaConfig.ts'
import type { MediaFileInput, StoredMediaAsset } from './StorageProvider.ts'
import { StorageProvider } from './StorageProvider.ts'

@singleton()
export class ImageService {
  constructor(
    private readonly storage: StorageProvider,
    private readonly config: MediaConfig,
  ) {}

  async uploadProductImage(productId: string, file: MediaFileInput): Promise<StoredMediaAsset> {
    this.validateImage(file)
    const relativePath = this.buildRelativePath(productId, file.filename)
    await this.storage.save(relativePath, file.buffer)
    return this.toStoredAsset(relativePath, file)
  }

  async replaceProductImage(
    productId: string,
    file: MediaFileInput,
    previousImageUrl?: string,
  ): Promise<StoredMediaAsset> {
    const uploaded = await this.uploadProductImage(productId, file)
    if (previousImageUrl) {
      await this.deleteProductImage(previousImageUrl)
    }
    return uploaded
  }

  async deleteProductImage(imageUrl: string): Promise<void> {
    const relativePath = this.extractRelativePath(imageUrl)
    if (!relativePath) {
      return
    }
    await this.storage.delete(relativePath)
  }

  resolvePublicUrl(relativePath: string): string {
    const base = this.config.publicBaseUrl.replace(/\/$/, '')
    const normalized = relativePath.replace(/^\/+/, '')
    return `${base}/${normalized}`
  }

  validateImage(file: MediaFileInput): void {
    if (!file.buffer?.length) {
      throw new ValidationError('Image file is required')
    }

    if (file.buffer.length > this.config.maxFileSizeBytes) {
      throw new ValidationError(`Image exceeds maximum size of ${this.config.maxFileSizeBytes} bytes`)
    }

    if (!this.config.allowedMimeTypes.includes(file.mimeType)) {
      throw new ValidationError(`Unsupported image type: ${file.mimeType}`)
    }

    const extension = path.extname(file.filename).toLowerCase()
    const allowedExtensions = new Set(['.jpg', '.jpeg', '.png', '.webp'])
    if (!allowedExtensions.has(extension)) {
      throw new ValidationError(`Unsupported image extension: ${extension || '(none)'}`)
    }
  }

  private buildRelativePath(productId: string, filename: string): string {
    const extension = path.extname(filename).toLowerCase() || this.mimeToExtension(filename)
    const safeProductId = productId.replace(/[^a-zA-Z0-9_-]/g, '_')
    const safeName = path
      .basename(filename, path.extname(filename))
      .replace(/[^a-zA-Z0-9_-]/g, '_')
    const unique = crypto.randomUUID()
    return path.posix.join('products', safeProductId, `${safeName}-${unique}${extension}`)
  }

  private mimeToExtension(filename: string): string {
    const lower = filename.toLowerCase()
    if (lower.endsWith('.png')) return '.png'
    if (lower.endsWith('.webp')) return '.webp'
    return '.jpg'
  }

  private toStoredAsset(relativePath: string, file: MediaFileInput): StoredMediaAsset {
    return {
      relativePath,
      publicUrl: this.resolvePublicUrl(relativePath),
      filename: file.filename,
      mimeType: file.mimeType,
      size: file.buffer.length,
    }
  }

  private extractRelativePath(imageUrl: string): string | undefined {
    const trimmed = imageUrl.trim()
    if (!trimmed) {
      return undefined
    }

    const base = this.config.publicBaseUrl.replace(/\/$/, '')
    if (trimmed.startsWith(base)) {
      return trimmed.slice(base.length).replace(/^\/+/, '')
    }

    if (/^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(trimmed)) {
      try {
        return new URL(trimmed).pathname.replace(/^\/+/, '')
      } catch {
        return undefined
      }
    }

    return trimmed.replace(/^\/+/, '')
  }
}
