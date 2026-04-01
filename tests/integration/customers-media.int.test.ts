import test from 'node:test'
import assert from 'node:assert/strict'
import { CustomerService } from '../../src/modules/customers/application/CustomerService.ts'
import { Customer } from '../../src/modules/customers/domain/Customer.ts'
import { ProductService } from '../../src/modules/catalog/application/ProductService.ts'
import { Product } from '../../src/modules/catalog/domain/Product.ts'
import { Money } from '../../src/modules/shared/types.ts'
import { ImageService } from '../../src/modules/media/application/ImageService.ts'
import { MediaConfig } from '../../src/modules/media/application/MediaConfig.ts'

test('customers-media: customer resolution and product image update work together', async () => {
  const customers: Customer[] = []
  const customerRepo = {
    findById: async (id: string) => customers.find((customer) => customer.id === id),
    findByPhone: async (phone: string) => customers.find((customer) => customer.phoneNumber === phone),
    findOrCreate: async (phone: string, name?: string) => {
      const existing = customers.find((customer) => customer.phoneNumber === phone)
      if (existing) {
        return existing
      }
      const customer = new Customer({
        _type: 'customer',
        id: `cust-${customers.length + 1}`,
        createdAt: Date.now(),
        phoneNumber: phone,
        name,
      })
      customers.push(customer)
      return customer
    },
    create: async (customer: Customer) => {
      customers.push(customer)
    },
    update: async (customer: Customer) => {
      const index = customers.findIndex((item) => item.id === customer.id)
      if (index >= 0) {
        customers[index] = customer
      }
    },
  }

  const service = new CustomerService(customerRepo as never)
  const first = await service.getContextBySender('573001234567@c.us', 'Andrea')
  const second = await service.getContextBySender('573001234567@c.us')
  assert.equal(first.id, second.id)
  assert.equal(customers.length, 1)

  const product = new Product({
    _type: 'product',
    id: 'prod-1',
    createdAt: Date.now(),
    name: 'Pan',
    basePrice: Money.fromPesos(5000),
    isAvailable: true,
    modifierGroups: [],
  })

  const products = [product]
  const productRepo = {
    findById: async (id: string) => products.find((item) => item.id === id),
    findByName: async () => [],
    findByCategory: async () => [],
    findAvailable: async () => products,
    findAllProducts: async () => products,
    search: async () => products,
    findFeatured: async () => products,
    findByPriceRange: async () => products,
    create: async () => {},
    update: async (item: Product) => {
      const index = products.findIndex((existing) => existing.id === item.id)
      if (index >= 0) {
        products[index] = item
      }
    },
    delete: async () => {},
  }

  const categoryRepo = {
    findById: async () => undefined,
  }

  const media = new ImageService(
    {
      save: async () => {},
      delete: async () => {},
    } as never,
    {
      storageDir: '/tmp/media',
      publicBaseUrl: 'http://localhost:3000/media',
      maxFileSizeBytes: 1024 * 1024,
      allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
    } as MediaConfig,
  )

  const productService = new ProductService(productRepo as never, categoryRepo as never, media)
  const updated = await productService.updateProductImage('prod-1', {
    filename: 'foto.jpg',
    mimeType: 'image/jpeg',
    buffer: Buffer.from('image-data'),
  })

  assert.match(updated.imageUrl ?? '', /http:\/\/localhost:3000\/media\/products\/prod-1\//)
})
