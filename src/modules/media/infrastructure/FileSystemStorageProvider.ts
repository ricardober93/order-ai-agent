import { singleton } from '@wabot-dev/framework'
import fs from 'node:fs/promises'
import path from 'node:path'
import { MediaConfig } from '../application/MediaConfig.ts'
import { StorageProvider } from '../application/StorageProvider.ts'

@singleton()
export class FileSystemStorageProvider extends StorageProvider {
  constructor(private readonly config: MediaConfig) {
    super()
  }

  async save(relativePath: string, content: Buffer): Promise<void> {
    const fullPath = this.resolvePath(relativePath)
    await fs.mkdir(path.dirname(fullPath), { recursive: true })
    await fs.writeFile(fullPath, content)
  }

  async delete(relativePath: string): Promise<void> {
    const fullPath = this.resolvePath(relativePath)
    await fs.rm(fullPath, { force: true })
  }

  private resolvePath(relativePath: string): string {
    return path.join(this.config.storageDir, relativePath)
  }
}
