// Product Service - Application Layer
// Business logic and use cases for products

import { singleton } from '@wabot-dev/framework'
import { ProductRepository } from '../infrastructure/ProductRepository.ts'
import { CategoryRepository } from '../infrastructure/CategoryRepository.ts'
import { Product } from '../domain/Product.ts'
import type { IProductData, IModifierGroupData } from '../domain/CatalogTypes.ts'
import type { Money } from '../../shared/types.ts'
import { NotFoundError, ValidationError, ConflictError } from '../../shared/errors.ts'
import { ImageService } from '../../media/application/ImageService.ts'
import type { MediaFileInput } from '../../media/application/StorageProvider.ts'

export interface CreateProductRequest {
  name: string
  description?: string
  basePrice: Money
  categoryId?: string
  modifierGroups?: IModifierGroupData[]
  imageUrl?: string
}

export interface UpdateProductRequest {
  name?: string
  description?: string
  basePrice?: Money
  categoryId?: string | null // null to remove from category
  modifierGroups?: IModifierGroupData[]
  imageUrl?: string | null // null to remove
}

@singleton()
export class ProductService {
  constructor(
    private productRepo: ProductRepository,
    private categoryRepo: CategoryRepository,
    private imageService: ImageService,
  ) {}

  async createProduct(request: CreateProductRequest): Promise<Product> {
    // Validate
    if (!request.name?.trim()) {
      throw new ValidationError('Product name is required')
    }
    if (request.basePrice < 0) {
      throw new ValidationError('Product price cannot be negative')
    }

    // Check if name already exists
    const existing = await this.productRepo.findByName(request.name)
    if (existing.length > 0) {
      throw new ConflictError(`Product with name "${request.name}" already exists`)
    }

    // Validate category if provided
    if (request.categoryId) {
      const category = await this.categoryRepo.findById(request.categoryId)
      if (!category) {
        throw new NotFoundError('Category', request.categoryId)
      }
    }

    // Create product
    const data: IProductData = {
      _type: 'product',
      name: request.name.trim(),
      description: request.description,
      basePrice: request.basePrice,
      categoryId: request.categoryId,
      modifierGroups: request.modifierGroups || [],
      imageUrl: request.imageUrl,
      isAvailable: true,
    }

    const product = new Product(data)
    await this.productRepo.create(product)
    return product
  }

  async updateProduct(productId: string, request: UpdateProductRequest): Promise<Product> {
    const product = await this.productRepo.findById(productId)
    if (!product) {
      throw new NotFoundError('Product', productId)
    }

    // Update fields
    if (request.name !== undefined) {
      if (!request.name.trim()) {
        throw new ValidationError('Product name cannot be empty')
      }
      // Check for name conflict
      const existing = await this.productRepo.findByName(request.name)
      const conflict = existing.find((p) => p.id !== productId)
      if (conflict) {
        throw new ConflictError(`Product with name "${request.name}" already exists`)
      }
      product.changeName(request.name.trim())
    }

    if (request.description !== undefined) {
      product.changeDescription(request.description)
    }

    if (request.basePrice !== undefined) {
      if (request.basePrice < 0) {
        throw new ValidationError('Product price cannot be negative')
      }
      product.changeBasePrice(request.basePrice)
    }

    if (request.categoryId !== undefined) {
      if (request.categoryId === null) {
        product.removeFromCategory()
      } else {
        const category = await this.categoryRepo.findById(request.categoryId)
        if (!category) {
          throw new NotFoundError('Category', request.categoryId)
        }
        product.assignToCategory(request.categoryId)
      }
    }

    if (request.modifierGroups !== undefined) {
      product.setModifierGroups(request.modifierGroups)
    }

    if (request.imageUrl !== undefined) {
      if (request.imageUrl === null) {
        product.clearImageUrl()
      } else {
        product.changeImageUrl(request.imageUrl)
      }
    }

    await this.productRepo.update(product)
    return product
  }

  async updateProductImage(productId: string, file: MediaFileInput): Promise<Product> {
    const product = await this.getProduct(productId)
    const uploaded = await this.imageService.replaceProductImage(product.id, file, product.imageUrl)
    product.changeImageUrl(uploaded.publicUrl)
    await this.productRepo.update(product)
    return product
  }

  async removeProductImage(productId: string): Promise<Product> {
    const product = await this.getProduct(productId)
    if (product.imageUrl) {
      await this.imageService.deleteProductImage(product.imageUrl)
      product.clearImageUrl()
      await this.productRepo.update(product)
    }
    return product
  }

  async deleteProduct(productId: string): Promise<void> {
    const product = await this.productRepo.findById(productId)
    if (!product) {
      throw new NotFoundError('Product', productId)
    }
    await this.productRepo.delete(product)
  }

  async getProduct(productId: string): Promise<Product> {
    const product = await this.productRepo.findById(productId)
    if (!product) {
      throw new NotFoundError('Product', productId)
    }
    return product
  }

  async listProducts(options?: {
    categoryId?: string
    availableOnly?: boolean
    search?: string
  }): Promise<Product[]> {
    if (options?.search) {
      return this.productRepo.search(options.search)
    }
    if (options?.categoryId) {
      return this.productRepo.findByCategory(options.categoryId)
    }
    if (options?.availableOnly !== false) {
      return this.productRepo.findAvailable()
    }
    return this.productRepo.findAllProducts()
  }

  async activateProduct(productId: string): Promise<Product> {
    const product = await this.getProduct(productId)
    product.activate()
    await this.productRepo.update(product)
    return product
  }

  async deactivateProduct(productId: string): Promise<Product> {
    const product = await this.getProduct(productId)
    product.deactivate()
    await this.productRepo.update(product)
    return product
  }

  async calculateProductPrice(
    productId: string,
    selectedModifiers: Array<{ groupId: string; modifierId: string }>,
  ): Promise<{ price: Money; errors: string[] }> {
    const product = await this.getProduct(productId)

    const validation = product.validateModifiers(selectedModifiers)
    if (!validation.valid) {
      return { price: 0, errors: validation.errors }
    }

    const price = product.calculatePrice(selectedModifiers)
    return { price, errors: [] }
  }

  async getFeaturedProducts(limit: number = 5): Promise<Product[]> {
    return this.productRepo.findFeatured(limit)
  }
}
