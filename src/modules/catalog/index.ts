// Catalog Module - Public exports

// Entities
export { Category } from './entities/Category.ts'
export { Product } from './entities/Product.ts'
export type {
  ICategoryData,
  IProductData,
  IModifierData,
  IModifierGroupData,
  ModifierType,
  IProductSnapshot,
} from './types/CatalogTypes.ts'

// Services
export {
  ProductService,
  type CreateProductRequest,
  type UpdateProductRequest,
} from './services/ProductService.ts'

// Repositories
export { CategoryRepository } from './repositories/CategoryRepository.ts'
export { ProductRepository } from './repositories/ProductRepository.ts'
