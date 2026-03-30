// Catalog Module - Public exports

// Domain
export { Category } from './domain/Category.js';
export { Product } from './domain/Product.js';
export type {
  ICategoryData,
  IProductData,
  IModifierData,
  IModifierGroupData,
  ModifierType,
  IProductSnapshot,
} from './domain/CatalogTypes.js';

// Application
export { ProductService, type CreateProductRequest, type UpdateProductRequest } from './application/ProductService.js';

// Infrastructure
export { CategoryRepository } from './infrastructure/CategoryRepository.js';
export { ProductRepository } from './infrastructure/ProductRepository.js';
