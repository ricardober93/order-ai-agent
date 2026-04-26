import test from 'node:test'
import assert from 'node:assert/strict'
import { CartService } from './CartService.ts'
import { Product } from '../../catalog/entities/Product.ts'
import { Customer } from '../../customers/entities/Customer.ts'
import { ValidationError } from '../../shared/errors.ts'
import { SERVICE_MODE } from '../types/OrderTypes.ts'

function buildProduct() {
  return new Product({
    _type: 'product',
    id: 'prod-1',
    createdAt: Date.now(),
    name: 'Pan de queso',
    basePrice: 4000,
    isAvailable: true,
    modifierGroups: [
      {
        id: 'size',
        name: 'Tamaño',
        required: true,
        multiSelect: false,
        modifiers: [
          { id: 'std', name: 'Estándar', type: 'size', priceAdjustment: 0 },
          { id: 'xl', name: 'XL', type: 'size', priceAdjustment: 1000 },
        ],
      },
    ],
  })
}

function buildCustomer(id: string) {
  return new Customer({
    _type: 'customer',
    id,
    phoneNumber: '+573001234567',
  })
}

test('CartService: getOrCreateCart returns same cart for same customer', async () => {
  const product = buildProduct()
  const customer = buildCustomer('cust-cart-1')

  const service = new CartService(
    { create: async () => {} },
    { findById: async () => product },
    { findById: async () => customer },
  )

  const first = await service.getOrCreateCart(customer.id, customer.phoneNumber)
  const second = await service.getOrCreateCart(customer.id, customer.phoneNumber)

  assert.equal(first.customerId, second.customerId)
  assert.equal(second.items.length, 0)
})

test('CartService: addToCart validates modifiers and merges identical items', async () => {
  const product = buildProduct()
  const customer = buildCustomer('cust-cart-2')
  const service = new CartService(
    { create: async () => {} },
    { findById: async () => product },
    { findById: async () => customer },
  )

  await assert.rejects(
    () =>
      service.addToCart({
        customerId: customer.id,
        customerPhone: customer.phoneNumber,
        productId: 'prod-1',
        quantity: 1,
        selectedModifiers: [],
      }),
    ValidationError,
  )

  await service.addToCart({
    customerId: customer.id,
    customerPhone: customer.phoneNumber,
    productId: 'prod-1',
    quantity: 1,
    selectedModifiers: [{ groupId: 'size', modifierId: 'std' }],
  })

  const updated = await service.addToCart({
    customerId: customer.id,
    customerPhone: customer.phoneNumber,
    productId: 'prod-1',
    quantity: 2,
    selectedModifiers: [{ groupId: 'size', modifierId: 'std' }],
  })

  assert.equal(updated.items.length, 1)
  assert.equal(updated.items[0].quantity, 3)
})

test('CartService: updateQuantity and removeFromCart update cart totals', async () => {
  const product = buildProduct()
  const customer = buildCustomer('cust-cart-3')
  const service = new CartService(
    { create: async () => {} },
    { findById: async () => product },
    { findById: async () => customer },
  )

  await service.addToCart({
    customerId: customer.id,
    customerPhone: customer.phoneNumber,
    productId: 'prod-1',
    quantity: 2,
    selectedModifiers: [{ groupId: 'size', modifierId: 'xl' }],
  })

  const afterQty = await service.updateQuantity({
    customerId: customer.id,
    productId: 'prod-1',
    quantity: 1,
  })
  assert.equal(afterQty.items[0].quantity, 1)

  const afterRemove = await service.removeFromCart(customer.id, 'prod-1')
  assert.equal(afterRemove.items.length, 0)
  assert.equal(afterRemove.total, 0)
})

test('CartService: confirmCart fails if empty and creates order when valid', async () => {
  const product = buildProduct()
  const customer = buildCustomer('cust-cart-4')
  let createdOrder: unknown

  const service = new CartService(
    {
      create: async (order: unknown) => {
        createdOrder = order
      },
    },
    { findById: async () => product },
    { findById: async () => customer },
  )

  await service.getOrCreateCart(customer.id, customer.phoneNumber)
  await assert.rejects(
    () => service.confirmCart(customer.id, 'Calle 7 # 20-10', 2000),
    ValidationError,
  )

  await service.addToCart({
    customerId: customer.id,
    customerPhone: customer.phoneNumber,
    productId: 'prod-1',
    quantity: 1,
    selectedModifiers: [{ groupId: 'size', modifierId: 'std' }],
  })

  const order = await service.confirmCart(customer.id, 'Calle 7 # 20-10', 2000)
  assert.ok(createdOrder)
  assert.equal(order.status, 'awaiting_deposit')
  assert.equal(order.depositAmount, 3000)
  assert.equal(order.remainingAmount, 3000)
  assert.equal(order.total, 6000)
  assert.equal(await service.getCart(customer.id), undefined)
})

test('CartService: confirmCart supports pickup flow without address', async () => {
  const product = buildProduct()
  const customer = buildCustomer('cust-cart-5')
  const service = new CartService(
    { create: async () => {} },
    { findById: async () => product },
    { findById: async () => customer },
  )

  await service.addToCart({
    customerId: customer.id,
    customerPhone: customer.phoneNumber,
    productId: 'prod-1',
    quantity: 1,
    selectedModifiers: [{ groupId: 'size', modifierId: 'std' }],
  })

  const order = await service.confirmCart(customer.id, '', 5000, undefined, SERVICE_MODE.PICKUP)
  assert.equal(order.serviceMode, SERVICE_MODE.PICKUP)
  assert.equal(order.deliveryFee, 0)
  assert.equal(order.deliveryAddress, '')
})
