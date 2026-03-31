// Catalog Module - Public exports

// Domain
export { Category } from './domain/Category.ts'
export { Product } from './domain/Product.ts'
export type {
  ICategoryData,
  IProductData,
  IModifierData,
  IModifierGroupData,
  ModifierType,
  IProductSnapshot,
} from './domain/CatalogTypes.ts'

// Application
export {
  ProductService,
  type CreateProductRequest,
  type UpdateProductRequest,
} from './application/ProductService.ts'

// Infrastructure
export { CategoryRepository } from './infrastructure/CategoryRepository.ts'
export { ProductRepository } from './infrastructure/ProductRepository.ts'
