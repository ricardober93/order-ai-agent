import { container, Logger } from '@wabot-dev/framework'
import { Product } from '../entities/Product'
import { Category } from '../entities/Category'
import { ProductRepository } from '../repositories/ProductRepository'
import { CategoryRepository } from '../repositories/CategoryRepository'

const DEFAULT_CATEGORIES = [
  {
    name: 'Tortas de Cumpleaños',
    description: 'Personalizadas con decoraciones temáticas para celebrar',
    sortOrder: 1,
  },
  {
    name: 'Tortas de Boda',
    description: 'Elegantes y sofisticadas, ideal para tu gran día',
    sortOrder: 2,
  },
  {
    name: 'Tortas Corporativas',
    description: 'Diseños personalizados para eventos empresariales',
    sortOrder: 3,
  },
  {
    name: 'Tortas Infantiles',
    description: 'Colores y personajes divertidos para los más pequeños',
    sortOrder: 4,
  },
]

const DEFAULT_PRODUCTS = [
  {
    name: 'Torta Cumpleaños Chocolate',
    description: 'Torta de chocolate moist con decoraciones festivas',
    price: 4500000,
    imageUrl: 'https://cdn.pixabay.com/photo/1578985545062-69928b1d9587_1280.jpg',
    categoryName: 'Tortas de Cumpleaños',
  },
  {
    name: 'Torta Cumpleaños Fresas',
    description: 'Torta de vainilla con fresas frescas y crema',
    price: 4800000,
    imageUrl: 'https://cdn.pixabay.com/photo/1565958012237-1f7f58f71f4f_1280.jpg',
    categoryName: 'Tortas de Cumpleaños',
  },
  {
    name: 'Torta Boda Clásica',
    description: 'Torta elegante de tres pisos con decoración premium',
    price: 25000000,
    imageUrl: 'https://cdn.pixabay.com/photo/1535252213951-3e3e6日510c3_1280.jpg',
    categoryName: 'Tortas de Boda',
  },
  {
    name: 'Torta Boda Moderna',
    description: 'Diseño minimalista con flores naturales',
    price: 28000000,
    imageUrl: 'https://cdn.pixabay.com/photo/1519340333755-56e9bf6b68a4_1280.jpg',
    categoryName: 'Tortas de Boda',
  },
  {
    name: 'Torta Corporativa Logo',
    description: 'Torta con el logo de tu empresa para eventos',
    price: 6000000,
    imageUrl: 'https://cdn.pixabay.com/photo-1558303926-f3c8a56d7c77_1280.jpg',
    categoryName: 'Tortas Corporativas',
  },
  {
    name: 'Torta Corporativa Celebración',
    description: 'Para aniversarios y logros del equipo',
    price: 5500000,
    imageUrl: 'https://cdn.pixabay.com/photo-1606890737304-95a9ff7e6032_1280.jpg',
    categoryName: 'Tortas Corporativas',
  },
  {
    name: 'Torta Infantil Unicornio',
    description: 'Colorida torta con figura de unicornio',
    price: 3800000,
    imageUrl: 'https://cdn.pixabay.com/photo/1558303926-f3c8a56d7c77_1280.jpg',
    categoryName: 'Tortas Infantiles',
  },
  {
    name: 'Torta Infantil Spiderman',
    description: 'Torta decorada con tu superhéroe favorito',
    price: 4000000,
    imageUrl: 'https://cdn.pixabay.com/photo-1578985545062-69928b1d9587_1280.jpg',
    categoryName: 'Tortas Infantiles',
  },
  {
    name: 'Torta Infantil Princesas',
    description: 'Torta decorada con personajes de princesas',
    price: 4200000,
    imageUrl: 'https://cdn.pixabay.com/photo-1565958012237-1f7f58f71f4f_1280.jpg',
    categoryName: 'Tortas Infantiles',
  },
  {
    name: 'Torta Cumpleaños Red Velvet',
    description: 'Torta roja de terciopelo con frosting de queso',
    price: 5000000,
    imageUrl: 'https://cdn.pixabay.com/photo/1606890737304-95a9ff7e6032_1280.jpg',
    categoryName: 'Tortas de Cumpleaños',
  },
]

export async function seedCatalog() {
  const logger = new Logger('seed:catalog')
  const productRepo = container.resolve(ProductRepository)
  const categoryRepo = container.resolve(CategoryRepository)

  // Ensure categories exist
  const existingCategories = await categoryRepo.findActive()
  const categoryMap = new Map<string, string>()

  if (existingCategories.length === 0) {
    logger.info('Creating default categories')
    for (const cat of DEFAULT_CATEGORIES) {
      const category = new Category({
        name: cat.name,
        description: cat.description,
        sortOrder: cat.sortOrder,
        isActive: true,
        _type: 'category',
      })
      await categoryRepo.create(category)
      categoryMap.set(cat.name, category.id)
      logger.info(`Created category: ${cat.name}`)
    }
  } else {
    // Build category map from existing categories
    for (const cat of existingCategories) {
      categoryMap.set(cat.name, cat.id)
    }
    logger.info(`Found ${existingCategories.length} existing categories`)
  }

  // Ensure products exist
  const existingProducts = await productRepo.findAllProducts()
  if (existingProducts.length === 0) {
    logger.info('Creating default products')
    for (const prod of DEFAULT_PRODUCTS) {
      const product = new Product({
        name: prod.name,
        description: prod.description,
        basePrice: prod.price,
        imageUrl: prod.imageUrl,
        categoryId: categoryMap.get(prod.categoryName),
        isAvailable: true,
        modifierGroups: [],
        _type: 'product',
      })
      await productRepo.create(product)
      logger.info(`Created product: ${prod.name}`)
    }
    logger.info(`Seed completed: ${DEFAULT_PRODUCTS.length} products created`)
  } else {
    logger.info(`Found ${existingProducts.length} existing products`)
  }
}
